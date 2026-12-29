from unittest.mock import patch
import socket

from cryptography.fernet import Fernet
from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from .crypto import decrypt_api_key, encrypt_api_key
from .models import AIUsageRecord, ProviderCredential


class ProviderCredentialTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(username="ai-user", password="a-secure-test-password")
        self.other = get_user_model().objects.create_user(username="other-user", password="a-secure-test-password")
        self.client = APIClient()
        self.client.force_authenticate(self.user)
        self.key = Fernet.generate_key().decode("ascii")

    @override_settings()
    def test_credentials_are_encrypted_and_never_returned(self):
        with self.settings(AI_CREDENTIAL_ENCRYPTION_KEY=self.key):
            secret = "sk-test-very-secret-value"
            response = self.client.post("/api/v1/ai/providers/", {"provider": "openai", "api_key": secret}, format="json")
            self.assertEqual(response.status_code, 201)
            self.assertNotIn(secret, str(response.data))
            record = ProviderCredential.objects.get(user=self.user, provider="openai")
            self.assertNotEqual(record.encrypted_api_key, secret)
            self.assertEqual(decrypt_api_key(record.encrypted_api_key), secret)
            listing = self.client.get("/api/v1/ai/providers/")
            self.assertEqual(listing.status_code, 200)
            self.assertNotIn(secret, str(listing.data))
            self.assertEqual(listing.data[0]["key_hint"], "alue")

    def test_missing_encryption_key_fails_closed(self):
        with self.settings(AI_CREDENTIAL_ENCRYPTION_KEY=""):
            response = self.client.post("/api/v1/ai/providers/", {"provider": "gemini", "api_key": "secret"}, format="json")
        self.assertEqual(response.status_code, 503)
        self.assertFalse(ProviderCredential.objects.exists())

    def test_user_cannot_list_or_delete_another_users_credential(self):
        with self.settings(AI_CREDENTIAL_ENCRYPTION_KEY=self.key):
            self.client.post("/api/v1/ai/providers/", {"provider": "anthropic", "api_key": "sk-ant-secret"}, format="json")
            other_client = APIClient()
            other_client.force_authenticate(self.other)
            self.assertEqual(other_client.get("/api/v1/ai/providers/").data, [])
            self.assertEqual(other_client.delete("/api/v1/ai/providers/anthropic/").status_code, 404)
            self.assertTrue(ProviderCredential.objects.filter(user=self.user, provider="anthropic").exists())

    def test_openrouter_provider_and_model_settings_can_be_saved(self):
        with self.settings(AI_CREDENTIAL_ENCRYPTION_KEY=self.key):
            response = self.client.post(
                "/api/v1/ai/providers/",
                {"provider": "openrouter", "api_key": "sk-or-test", "base_url": "https://openrouter.ai/api/v1", "default_model": "openai/example-model"},
                format="json",
            )
            self.assertEqual(response.status_code, 201)
            record = ProviderCredential.objects.get(user=self.user, provider="openrouter")
            self.assertEqual(record.base_url, "https://openrouter.ai/api/v1")
            self.assertEqual(record.default_model, "openai/example-model")

    def test_custom_provider_requires_https_endpoint(self):
        with self.settings(AI_CREDENTIAL_ENCRYPTION_KEY=self.key):
            response = self.client.post(
                "/api/v1/ai/providers/",
                {"provider": "custom", "api_key": "secret", "base_url": "http://localhost:11434/v1"},
                format="json",
            )
        self.assertEqual(response.status_code, 400)

    @patch("apps.ai.views._provider_reply", return_value="CONNECTED")
    def test_provider_connection_check_verifies_only_the_signed_in_users_key(self, mocked_reply):
        with self.settings(AI_CREDENTIAL_ENCRYPTION_KEY=self.key):
            self.client.post("/api/v1/ai/providers/", {"provider": "openai", "api_key": "sk-test", "default_model": "gpt-4o-mini"}, format="json")
            response = self.client.post("/api/v1/ai/providers/verify/", {"provider": "openai"}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertIsNotNone(ProviderCredential.objects.get(user=self.user, provider="openai").verified_at)
        mocked_reply.assert_called_once()

    @patch("apps.ai.views._provider_reply", return_value="Here is a useful explanation.")
    def test_ai_assist_requires_explicit_consent_and_sends_only_prompt(self, mocked_reply):
        with self.settings(AI_CREDENTIAL_ENCRYPTION_KEY=self.key):
            self.client.post("/api/v1/ai/providers/", {"provider": "openai", "api_key": "sk-test", "default_model": "gpt-4o-mini"}, format="json")
            refused = self.client.post("/api/v1/ai/assist/", {"provider": "openai", "prompt": "Explain photosynthesis."}, format="json")
            self.assertEqual(refused.status_code, 400)
            response = self.client.post("/api/v1/ai/assist/", {"provider": "openai", "prompt": "Explain photosynthesis.", "consent": True}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["answer"], "Here is a useful explanation.")
        self.assertIn("Only the text you entered was sent", response.data["notice"])
        mocked_reply.assert_called_once_with(ProviderCredential.objects.get(user=self.user, provider="openai"), "Explain photosynthesis.")
        usage=AIUsageRecord.objects.get(user=self.user)
        self.assertEqual(usage.input_chars,len("Explain photosynthesis."))
        self.assertEqual(usage.request_kind,"assistance")
        self.assertFalse(hasattr(usage,"prompt"))

    def test_ai_usage_summary_is_private_and_contains_no_prompt_text(self):
        AIUsageRecord.objects.create(user=self.user,provider="openai",model="gpt-test",request_kind="assistance",input_chars=12,output_chars=34)
        own=self.client.get("/api/v1/ai/usage/")
        self.assertEqual(own.status_code,200)
        self.assertEqual(own.data["requests_this_month"],1)
        self.assertEqual(own.data["input_characters_this_month"],12)
        self.assertNotIn("prompt",own.data)
        other=APIClient(); other.force_authenticate(self.other)
        self.assertEqual(other.get("/api/v1/ai/usage/").data["requests_all_time"],0)

    def test_ai_assist_cannot_use_another_users_provider_credential(self):
        response = self.client.post("/api/v1/ai/assist/", {"provider": "openai", "prompt": "Hello", "consent": True}, format="json")
        self.assertEqual(response.status_code, 404)

    @patch("apps.ai.views.socket.getaddrinfo", return_value=[(None, None, None, None, ("127.0.0.1", 443))])
    def test_custom_endpoint_cannot_target_private_network(self, mocked_dns):
        with self.settings(AI_CREDENTIAL_ENCRYPTION_KEY=self.key):
            response = self.client.post(
                "/api/v1/ai/providers/",
                {"provider": "custom", "api_key": "secret", "base_url": "https://internal.example/v1"},
                format="json",
            )
        self.assertEqual(response.status_code, 400)
        self.assertFalse(ProviderCredential.objects.filter(user=self.user, provider="custom").exists())

    @patch("apps.ai.views.socket.create_connection")
    @patch("apps.ai.views.ssl.create_default_context")
    def test_custom_https_connection_uses_pinned_ip_and_original_tls_hostname(self, mock_context, mock_create_connection):
        raw_socket = object()
        tls_socket = object()
        mock_create_connection.return_value = raw_socket
        mock_context.return_value.wrap_socket.return_value = tls_socket

        from .views import _PinnedHTTPSConnection
        connection = _PinnedHTTPSConnection(
            "api.example.com",
            "93.184.216.34",
            port=443,
            context=mock_context.return_value,
        )
        connection.connect()

        mock_create_connection.assert_called_once_with(
            ("93.184.216.34", 443),
            connection.timeout,
            connection.source_address,
        )
        mock_context.return_value.wrap_socket.assert_called_once_with(
            raw_socket,
            server_hostname="api.example.com",
        )

    @patch("apps.ai.views.socket.create_connection")
    @patch("apps.ai.views.socket.getaddrinfo", return_value=[
        (socket.AF_INET, socket.SOCK_STREAM, 6, "", ("127.0.0.1", 443))
    ])
    def test_custom_endpoint_is_rechecked_and_private_dns_is_blocked_at_request_time(self, mocked_dns, mocked_connect):
        from .views import _post_custom_json
        with self.assertRaisesMessage(ValueError, "public IP addresses"):
            _post_custom_json(
                "https://api.example.com/v1",
                {"model": "test"},
                {"authorization": "Bearer test"},
            )
        mocked_dns.assert_called_once()
        mocked_connect.assert_not_called()

    def test_assistance_requires_a_model_id(self):
        with self.settings(AI_CREDENTIAL_ENCRYPTION_KEY=self.key):
            self.client.post("/api/v1/ai/providers/", {"provider": "openai", "api_key": "sk-test"}, format="json")
            response = self.client.post("/api/v1/ai/assist/", {"provider": "openai", "prompt": "Explain photosynthesis.", "consent": True}, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertIn("model ID", response.data["detail"])

    def test_provider_verify_and_assist_reject_non_object_payloads(self):
        verify = self.client.post("/api/v1/ai/providers/verify/", ["openai"], format="json")
        assist = self.client.post("/api/v1/ai/assist/", ["openai"], format="json")
        self.assertEqual(verify.status_code, 400)
        self.assertEqual(assist.status_code, 400)

    def test_ai_endpoints_reject_non_string_provider_values(self):
        with self.settings(AI_CREDENTIAL_ENCRYPTION_KEY=self.key):
            self.client.post("/api/v1/ai/providers/", {"provider": "openai", "api_key": "sk-test"}, format="json")
            verify = self.client.post("/api/v1/ai/providers/verify/", {"provider": ["openai"]}, format="json")
            assist = self.client.post(
                "/api/v1/ai/assist/",
                {"provider": ["openai"], "prompt": "Hello", "consent": True},
                format="json",
            )
        self.assertEqual(verify.status_code, 400)
        self.assertEqual(assist.status_code, 400)

    def test_invalid_provider_is_rejected(self):
        response = self.client.post("/api/v1/ai/providers/", {"provider": "unknown", "api_key": "secret"}, format="json")
        self.assertEqual(response.status_code, 400)
