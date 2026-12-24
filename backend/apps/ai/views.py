import http.client
import ipaddress
import json
import socket
import ssl
import urllib.error
import urllib.parse
import urllib.request

from django.core.exceptions import ImproperlyConfigured
from django.db.models import Count, Sum
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.response import Response
from rest_framework.views import APIView

from .crypto import decrypt_api_key, encrypt_api_key
from .models import AIUsageRecord, ProviderCredential


PROVIDER_BASE_URLS = {
    "openai": "https://api.openai.com/v1",
    "mistral": "https://api.mistral.ai/v1",
    "groq": "https://api.groq.com/openai/v1",
    "openrouter": "https://openrouter.ai/api/v1",
    "deepseek": "https://api.deepseek.com",
}
MAX_PROMPT_CHARS = 12000


def _resolve_public_endpoint(hostname):
    try:
        addresses = socket.getaddrinfo(hostname, 443, type=socket.SOCK_STREAM)
    except OSError as exc:
        raise ValueError("The custom endpoint hostname could not be resolved.") from exc
    if not addresses:
        raise ValueError("The custom endpoint hostname could not be resolved.")
    public_addresses = []
    for address in addresses:
        ip = ipaddress.ip_address(address[4][0])
        if not ip.is_global:
            raise ValueError("The custom endpoint must resolve only to public IP addresses.")
        if str(ip) not in public_addresses:
            public_addresses.append(str(ip))
    return public_addresses


def _validate_custom_endpoint(value):
    parsed = urllib.parse.urlparse(value)
    if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password or parsed.query or parsed.fragment:
        raise ValueError("Use a public HTTPS API base URL without credentials, query parameters or fragments.")
    if parsed.port not in (None, 443):
        raise ValueError("Custom API endpoints must use HTTPS on port 443.")
    _resolve_public_endpoint(parsed.hostname)
    return value.rstrip("/")


class _PinnedHTTPSConnection(http.client.HTTPSConnection):
    def __init__(self, hostname, pinned_ip, **kwargs):
        self._pinned_ip = pinned_ip
        super().__init__(hostname, **kwargs)

    def connect(self):
        sock = socket.create_connection((self._pinned_ip, self.port), self.timeout, self.source_address)
        if self._tunnel_host:
            self._tunnel()
        self.sock = self._context.wrap_socket(sock, server_hostname=self.host)


def _post_custom_json(base_url, payload, headers, timeout=25):
    parsed = urllib.parse.urlparse(base_url)
    addresses = _resolve_public_endpoint(parsed.hostname)
    # Connect to the exact public IP returned by this resolution. TLS still
    # verifies the certificate against the original hostname (SNI/hostname check).
    connection = _PinnedHTTPSConnection(
        parsed.hostname,
        addresses[0],
        port=443,
        timeout=timeout,
        context=ssl.create_default_context(),
    )
    path = parsed.path.rstrip("/") + "/chat/completions"
    body = json.dumps(payload).encode("utf-8")
    try:
        connection.request("POST", path, body=body, headers={**headers, "content-type": "application/json"})
        response = connection.getresponse()
        if 300 <= response.status < 400:
            raise ValueError("The custom API endpoint may not redirect requests.")
        if response.status in (401, 403):
            raise ValueError("The provider rejected this API key. Check the key and account permissions.")
        if response.status == 429:
            raise ValueError("The provider rate limit or account quota was reached. Check your provider billing and limits.")
        if response.status in (400, 404):
            raise ValueError("The provider rejected the model or request. Check the model ID and provider documentation.")
        if response.status < 200 or response.status >= 300:
            raise ValueError("The AI provider returned an error. Try again later.")
        raw = response.read(1024 * 1024).decode("utf-8", errors="replace")
        return json.loads(raw)
    except (OSError, TimeoutError, http.client.HTTPException) as exc:
        raise ValueError("Could not reach the AI provider. Check the endpoint and try again.") from exc
    except json.JSONDecodeError as exc:
        raise ValueError("The provider returned an unreadable response.") from exc
    finally:
        connection.close()


def _post_json(url, payload, headers, timeout=25):
    body = json.dumps(payload).encode("utf-8")
    request = urllib.request.Request(url, data=body, headers={**headers, "content-type": "application/json"}, method="POST")
    opener = urllib.request.build_opener(_NoRedirect())
    try:
        with opener.open(request, timeout=timeout) as response:
            raw = response.read(1024 * 1024).decode("utf-8", errors="replace")
            return json.loads(raw)
    except urllib.error.HTTPError as exc:
        # Never echo provider response bodies: they may contain sensitive diagnostics.
        if exc.code in (401, 403):
            raise ValueError("The provider rejected this API key. Check the key and account permissions.") from exc
        if exc.code == 429:
            raise ValueError("The provider rate limit or account quota was reached. Check your provider billing and limits.") from exc
        if exc.code in (400, 404):
            raise ValueError("The provider rejected the model or request. Check the model ID and provider documentation.") from exc
        raise ValueError("The AI provider returned an error. Try again later.") from exc
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        raise ValueError("Could not reach the AI provider. Check the endpoint and try again.") from exc
    except json.JSONDecodeError as exc:
        raise ValueError("The provider returned an unreadable response.") from exc


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def _provider_reply(credential, prompt):
    key = decrypt_api_key(credential.encrypted_api_key)
    provider = credential.provider
    model = credential.default_model.strip()
    if not model:
        raise ValueError("Add a model ID in AI provider settings before using this connection.")
    if provider in PROVIDER_BASE_URLS or provider == "custom":
        base = PROVIDER_BASE_URLS.get(provider, credential.base_url)
        if provider == "custom":
            base = _validate_custom_endpoint(base)
        if not base:
            raise ValueError("Add a valid API base URL for this provider.")
        request_payload = {"model": model, "messages": [{"role": "user", "content": prompt}], "max_tokens": 1200}
        request_headers = {"authorization": "Bearer " + key}
        if provider == "custom":
            data = _post_custom_json(base, request_payload, request_headers)
        else:
            data = _post_json(
                base.rstrip("/") + "/chat/completions",
                request_payload,
                request_headers,
            )
        try:
            return data["choices"][0]["message"]["content"]
        except (KeyError, IndexError, TypeError) as exc:
            raise ValueError("The provider response did not contain a text answer.") from exc
    if provider == "anthropic":
        data = _post_json(
            "https://api.anthropic.com/v1/messages",
            {"model": model, "max_tokens": 1200, "messages": [{"role": "user", "content": prompt}]},
            {"x-api-key": key, "anthropic-version": "2023-06-01"},
        )
        try:
            return "\n".join(item["text"] for item in data["content"] if item.get("type") == "text")
        except (KeyError, TypeError) as exc:
            raise ValueError("Anthropic did not return a text answer.") from exc
    if provider == "gemini":
        encoded_model = urllib.parse.quote(model, safe="-_.")
        data = _post_json(
            "https://generativelanguage.googleapis.com/v1beta/models/" + encoded_model + ":generateContent",
            {"contents": [{"parts": [{"text": prompt}]}], "generationConfig": {"temperature": 0.3, "maxOutputTokens": 1200}},
            {"x-goog-api-key": key},
        )
        try:
            return "\n".join(part["text"] for part in data["candidates"][0]["content"]["parts"] if "text" in part)
        except (KeyError, IndexError, TypeError) as exc:
            raise ValueError("Gemini did not return a text answer.") from exc
    raise ValueError("Unsupported AI provider.")


def _record_usage(user, credential, kind, prompt, answer):
    AIUsageRecord.objects.create(
        user=user,
        provider=credential.provider,
        model=credential.default_model,
        request_kind=kind,
        input_chars=len(prompt),
        output_chars=len(answer),
    )


class AIUsageView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        now = timezone.now()
        month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        records = AIUsageRecord.objects.filter(user=request.user)
        monthly = records.filter(created_at__gte=month_start)
        by_provider = list(monthly.values("provider").annotate(
            requests=Count("id"),
            input_characters=Sum("input_chars"),
            output_characters=Sum("output_chars"),
        ).order_by("provider"))
        return Response({
            "requests_this_month": monthly.count(),
            "requests_all_time": records.count(),
            "input_characters_this_month": monthly.aggregate(total=Sum("input_chars"))["total"] or 0,
            "output_characters_this_month": monthly.aggregate(total=Sum("output_chars"))["total"] or 0,
            "by_provider": by_provider,
            "note": "CampusFlow records request counts and character totals only. It does not store prompt or response text, and these figures are not a dollar-cost estimate.",
        })


class ProviderCredentialListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        credentials = ProviderCredential.objects.filter(user=request.user)
        return Response([
            {
                "provider": item.provider,
                "base_url": item.base_url,
                "default_model": item.default_model,
                "key_hint": item.key_hint,
                "created_at": item.created_at,
                "updated_at": item.updated_at,
                "verified_at": item.verified_at,
            }
            for item in credentials
        ])

    def post(self, request):
        data = request.data if isinstance(request.data, dict) else {}
        provider = data.get("provider")
        api_key = data.get("api_key")
        allowed = {choice[0] for choice in ProviderCredential.PROVIDERS}
        if provider not in allowed:
            return Response({"detail": "Choose a supported AI provider."}, status=400)
        if not isinstance(api_key, str) or not api_key.strip() or len(api_key) > 4096:
            return Response({"detail": "A valid API key is required."}, status=400)
        api_key = api_key.strip()
        base_url = PROVIDER_BASE_URLS.get(provider, "")
        if provider == "custom":
            try:
                base_url = _validate_custom_endpoint(str(data.get("base_url", "")).strip())
            except ValueError as exc:
                return Response({"detail": str(exc)}, status=400)
        default_model = str(data.get("default_model", "")).strip()[:160]
        try:
            encrypted = encrypt_api_key(api_key)
        except ImproperlyConfigured as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        credential, _ = ProviderCredential.objects.update_or_create(
            user=request.user,
            provider=provider,
            defaults={"encrypted_api_key": encrypted, "key_hint": api_key[-4:], "base_url": base_url, "default_model": default_model, "verified_at": None},
        )
        return Response(
            {"provider": credential.provider, "key_hint": credential.key_hint, "verified_at": None,
             "detail": "Credential encrypted and saved. Use Test connection before sending any content."},
            status=status.HTTP_201_CREATED,
        )


class ProviderCredentialDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, provider):
        if provider not in {choice[0] for choice in ProviderCredential.PROVIDERS}:
            return Response({"detail": "Unknown provider."}, status=400)
        deleted, _ = ProviderCredential.objects.filter(user=request.user, provider=provider).delete()
        if not deleted:
            return Response({"detail": "No credential found for this provider."}, status=404)
        return Response(status=status.HTTP_204_NO_CONTENT)


class ProviderVerifyView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "ai_verify"

    def post(self, request):
        if not isinstance(request.data, dict):
            return Response({"detail": "Provider verification must be sent as a JSON object."}, status=400)
        provider = request.data.get("provider", "")
        allowed = {choice[0] for choice in ProviderCredential.PROVIDERS}
        if not isinstance(provider, str) or provider not in allowed:
            return Response({"detail": "Choose a supported AI provider."}, status=400)
        credential = ProviderCredential.objects.filter(user=request.user, provider=provider).first()
        if not credential:
            return Response({"detail": "Connect this provider first."}, status=404)
        if not credential.default_model.strip():
            return Response({"detail": "Add the exact model ID from your provider settings before testing this connection."}, status=400)
        try:
            verification_prompt = "Reply with exactly the single word CONNECTED."
            reply = _provider_reply(credential, verification_prompt)
        except (ValueError, ImproperlyConfigured) as exc:
            return Response({"detail": str(exc)}, status=400)
        if not isinstance(reply, str) or "CONNECTED" not in reply.upper():
            return Response({"detail": "The provider responded, but the connection check did not receive the expected confirmation."}, status=502)
        _record_usage(request.user, credential, "verification", verification_prompt, reply)
        credential.verified_at = timezone.now()
        credential.save(update_fields=["verified_at", "updated_at"])
        return Response({"provider": provider, "verified_at": credential.verified_at, "detail": "Connection verified. No student profile or files were sent."})


class AiAssistView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "ai_assist"

    def post(self, request):
        if not isinstance(request.data, dict):
            return Response({"detail": "AI assistance must be sent as a JSON object."}, status=400)
        provider = request.data.get("provider", "")
        prompt = request.data.get("prompt", "")
        consent = request.data.get("consent") is True
        allowed = {choice[0] for choice in ProviderCredential.PROVIDERS}
        if not isinstance(provider, str) or provider not in allowed:
            return Response({"detail": "Choose a supported AI provider."}, status=400)
        if not consent:
            return Response({"detail": "Confirm that you understand your prompt will be sent to the selected AI provider."}, status=400)
        if not isinstance(prompt, str) or not prompt.strip() or len(prompt) > MAX_PROMPT_CHARS:
            return Response({"detail": "Enter a prompt of up to 12,000 characters."}, status=400)
        credential = ProviderCredential.objects.filter(user=request.user, provider=provider).first()
        if not credential:
            return Response({"detail": "Connect this provider first."}, status=404)
        if not credential.default_model.strip():
            return Response({"detail": "Add the exact model ID from your provider settings before using AI assistance."}, status=400)
        try:
            answer = _provider_reply(credential, prompt.strip())
        except (ValueError, ImproperlyConfigured) as exc:
            return Response({"detail": str(exc)}, status=400)
        if not isinstance(answer, str) or not answer.strip():
            return Response({"detail": "The provider returned an empty response."}, status=502)
        _record_usage(request.user, credential, "assistance", prompt.strip(), answer)
        return Response({
            "provider": provider,
            "model": credential.default_model,
            "answer": answer[:20000],
            "notice": "Only the text you entered was sent to the selected provider. CampusFlow did not attach your profile, files, projects or application data. Review the answer and verify all facts.",
        })
