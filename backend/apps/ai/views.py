from django.core.exceptions import ImproperlyConfigured
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .crypto import encrypt_api_key
from .models import ProviderCredential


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
        base_url = str(data.get("base_url", "")).strip().rstrip("/")
        default_model = str(data.get("default_model", "")).strip()[:160]
        if provider == "custom":
            from urllib.parse import urlparse
            parsed = urlparse(base_url)
            if parsed.scheme != "https" or not parsed.netloc or parsed.username or parsed.password:
                return Response({"detail": "A custom endpoint must use a valid HTTPS URL."}, status=400)
        elif base_url:
            from urllib.parse import urlparse
            parsed = urlparse(base_url)
            if parsed.scheme != "https" or not parsed.netloc or parsed.username or parsed.password:
                return Response({"detail": "Provider endpoint must be a valid HTTPS URL."}, status=400)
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
             "detail": "Credential stored securely. Provider verification and AI requests are not enabled yet."},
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
