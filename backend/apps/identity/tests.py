from django.contrib.auth import get_user_model
from django.core import mail
from django.core.cache import cache
from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()


class RegistrationApiTests(APITestCase):
    def register(self, username, email):
        return self.client.post(
            "/api/v1/auth/register/",
            {
                "username": username,
                "email": email,
                "password": "A-strong-password-2026!",
                "terms_accepted": True,
            },
            format="json",
        )

    def test_register_creates_user_with_hashed_password(self):
        response = self.register("khadija", "khadija@example.com")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        user = User.objects.get(username="khadija")
        self.assertTrue(user.check_password("A-strong-password-2026!"))
        self.assertNotEqual(user.password, "A-strong-password-2026!")
        from apps.core.models import UserPreference
        consent = UserPreference.objects.get(owner=user, key="legal-consent")
        self.assertEqual(consent.value["source"], "registration")
        self.assertTrue(consent.value["accepted_at"])
        self.assertEqual(consent.value["terms_version"], "2026-12-22")

    def test_registration_requires_explicit_terms_and_privacy_consent(self):
        response = self.client.post(
            "/api/v1/auth/register/",
            {"username": "no-consent", "email": "no-consent@example.com", "password": "A-strong-password-2026!"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(User.objects.filter(username="no-consent").exists())

    def test_login_returns_short_lived_tokens(self):
        User.objects.create_user(username="member", email="member@example.com", password="A-strong-password-2026!")
        response = self.client.post("/api/v1/auth/token/", {"username": "member", "password": "A-strong-password-2026!"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)

    def test_duplicate_email_uses_generic_registration_error(self):
        User.objects.create_user(username="first", email="same@example.com", password="A-strong-password-2026!")
        response = self.register("second", "SAME@example.com")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data, {"non_field_errors": ["Impossible de créer ce compte avec ces informations. Vérifie les champs ou essaie de te connecter."]})

    def test_duplicate_username_uses_same_generic_registration_error(self):
        User.objects.create_user(username="taken", email="first@example.com", password="A-strong-password-2026!")
        response = self.register("taken", "second@example.com")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data, {"non_field_errors": ["Impossible de créer ce compte avec ces informations. Vérifie les champs ou essaie de te connecter."]})


class PasswordResetApiTests(APITestCase):
    request_url = "/api/v1/auth/password-reset/"
    confirm_url = "/api/v1/auth/password-reset/confirm/"
    generic_response = {"detail": "Si un compte correspond à cette adresse, un lien de réinitialisation sera envoyé."}

    def setUp(self):
        cache.clear()
        self.addCleanup(cache.clear)

    @override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend", DEFAULT_FROM_EMAIL="CampusFlow <no-reply@example.com>", FRONTEND_URL="https://campusflow.example.com")
    def test_request_sends_link_for_existing_account(self):
        user = User.objects.create_user(username="member", email="member@example.com", password="A-strong-password-2026!")
        response = self.client.post(self.request_url, {"email": user.email}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, self.generic_response)
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn("/reset-password?uid=", mail.outbox[0].body)
        self.assertIn("&token=", mail.outbox[0].body)

    @override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend", DEFAULT_FROM_EMAIL="CampusFlow <no-reply@example.com>", FRONTEND_URL="https://campusflow.example.com")
    def test_unknown_email_gets_same_response_without_email(self):
        response = self.client.post(self.request_url, {"email": "unknown@example.com"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, self.generic_response)
        self.assertEqual(len(mail.outbox), 0)

    @override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend", DEFAULT_FROM_EMAIL="CampusFlow <no-reply@example.com>", FRONTEND_URL="https://campusflow.example.com")
    def test_valid_token_changes_password_and_cannot_be_reused(self):
        import re
        from urllib.parse import parse_qs, urlparse

        from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken
        from rest_framework_simplejwt.tokens import RefreshToken

        user = User.objects.create_user(username="member", email="member@example.com", password="A-strong-password-2026!")
        existing_refresh = RefreshToken.for_user(user)
        self.client.post(self.request_url, {"email": user.email}, format="json")
        link = re.search(r"https://campusflow\.example\.com/reset-password\?[^\s]+", mail.outbox[0].body)
        self.assertIsNotNone(link)
        query = parse_qs(urlparse(link.group(0)).query)
        payload = {"uid": query["uid"][0], "token": query["token"][0], "new_password": "Another-strong-password-2026!"}
        response = self.client.post(self.confirm_url, payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        user.refresh_from_db()
        self.assertTrue(user.check_password(payload["new_password"]))
        outstanding = OutstandingToken.objects.get(jti=existing_refresh["jti"])
        self.assertTrue(BlacklistedToken.objects.filter(token=outstanding).exists())
        refresh_response = self.client.post(
            "/api/v1/auth/token/refresh/",
            {"refresh": str(existing_refresh)},
            format="json",
        )
        self.assertEqual(refresh_response.status_code, status.HTTP_401_UNAUTHORIZED)
        replay = self.client.post(self.confirm_url, payload, format="json")
        self.assertEqual(replay.status_code, status.HTTP_400_BAD_REQUEST)

    def test_non_object_confirmation_payload_is_rejected(self):
        response = self.client.post(self.confirm_url, ["unexpected", "payload"], format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data, {"detail": "Ce lien de réinitialisation est invalide ou a expiré."})

    def test_invalid_token_is_rejected(self):
        from django.utils.encoding import force_bytes
        from django.utils.http import urlsafe_base64_encode

        user = User.objects.create_user(username="member", email="member@example.com", password="A-strong-password-2026!")
        response = self.client.post(self.confirm_url, {"uid": urlsafe_base64_encode(force_bytes(user.pk)), "token": "invalid-token", "new_password": "Another-strong-password-2026!"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_weak_password_is_rejected(self):
        from django.contrib.auth.tokens import default_token_generator
        from django.utils.encoding import force_bytes
        from django.utils.http import urlsafe_base64_encode

        user = User.objects.create_user(username="member", email="member@example.com", password="A-strong-password-2026!")
        response = self.client.post(self.confirm_url, {"uid": urlsafe_base64_encode(force_bytes(user.pk)), "token": default_token_generator.make_token(user), "new_password": "123"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class AuthenticationThrottleTests(APITestCase):
    @override_settings(REST_FRAMEWORK={"DEFAULT_THROTTLE_CLASSES": ["rest_framework.throttling.ScopedRateThrottle"], "DEFAULT_THROTTLE_RATES": {"auth_register": "5/hour"}})
    def test_registration_is_rate_limited(self):
        cache.clear()
        payload = {"username": "rate-limited", "email": "rate-limited@example.com", "password": "A-strong-password-2026!"}
        responses = [self.client.post("/api/v1/auth/register/", payload, format="json") for _ in range(6)]
        self.assertEqual(responses[-1].status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        cache.clear()

    @override_settings(REST_FRAMEWORK={"DEFAULT_THROTTLE_CLASSES": ["rest_framework.throttling.ScopedRateThrottle"], "DEFAULT_THROTTLE_RATES": {"auth_login": "10/minute"}})
    def test_login_is_rate_limited(self):
        cache.clear()
        self.addCleanup(cache.clear)
        payload = {"username": "unknown", "password": "not-the-password"}
        responses = [self.client.post("/api/v1/auth/token/", payload, format="json") for _ in range(11)]
        self.assertEqual(responses[-1].status_code, status.HTTP_429_TOO_MANY_REQUESTS)

class SessionTokenLifecycleTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="session-member",
            email="session-member@example.com",
            password="A-strong-password-2026!",
        )

    def test_refresh_rotates_token_and_blacklists_previous_refresh(self):
        from rest_framework_simplejwt.tokens import RefreshToken

        login = self.client.post(
            "/api/v1/auth/token/",
            {"username": self.user.username, "password": "A-strong-password-2026!"},
            format="json",
        )
        self.assertEqual(login.status_code, status.HTTP_200_OK)
        original_refresh = login.data["refresh"]

        refreshed = self.client.post(
            "/api/v1/auth/token/refresh/",
            {"refresh": original_refresh},
            format="json",
        )
        self.assertEqual(refreshed.status_code, status.HTTP_200_OK)
        self.assertIn("access", refreshed.data)
        self.assertIn("refresh", refreshed.data)
        self.assertNotEqual(refreshed.data["refresh"], original_refresh)

        replay = self.client.post(
            "/api/v1/auth/token/refresh/",
            {"refresh": original_refresh},
            format="json",
        )
        self.assertEqual(replay.status_code, status.HTTP_401_UNAUTHORIZED)

        next_refresh = self.client.post(
            "/api/v1/auth/token/refresh/",
            {"refresh": refreshed.data["refresh"]},
            format="json",
        )
        self.assertEqual(next_refresh.status_code, status.HTTP_200_OK)

    def test_explicit_blacklist_revokes_refresh_token(self):
        from rest_framework_simplejwt.tokens import RefreshToken

        refresh = str(RefreshToken.for_user(self.user))
        blacklist = self.client.post(
            "/api/v1/auth/token/blacklist/",
            {"refresh": refresh},
            format="json",
        )
        self.assertEqual(blacklist.status_code, status.HTTP_200_OK)

        replay = self.client.post(
            "/api/v1/auth/token/refresh/",
            {"refresh": refresh},
            format="json",
        )
        self.assertEqual(replay.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_inactive_account_cannot_log_in(self):
        self.user.is_active = False
        self.user.save(update_fields=["is_active"])

        response = self.client.post(
            "/api/v1/auth/token/",
            {"username": self.user.username, "password": "A-strong-password-2026!"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

