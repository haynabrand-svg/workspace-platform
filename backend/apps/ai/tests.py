import os

from cryptography.fernet import Fernet
from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from .crypto import decrypt_api_key, encrypt_api_key
from .models import ProviderCredential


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

    def test_invalid_provider_is_rejected(self):
        response = self.client.post("/api/v1/ai/providers/", {"provider": "unknown", "api_key": "secret"}, format="json")
        self.assertEqual(response.status_code, 400)
