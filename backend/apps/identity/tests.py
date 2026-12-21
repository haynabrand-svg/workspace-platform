from django.contrib.auth import get_user_model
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
            },
            format="json",
        )

    def test_register_creates_user_with_hashed_password(self):
        response = self.register("khadija", "khadija@example.com")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        user = User.objects.get(username="khadija")
        self.assertTrue(user.check_password("A-strong-password-2026!"))
        self.assertNotEqual(user.password, "A-strong-password-2026!")

    def test_login_returns_short_lived_tokens(self):
        User.objects.create_user(
            username="member",
            email="member@example.com",
            password="A-strong-password-2026!",
        )
        response = self.client.post(
            "/api/v1/auth/token/",
            {"username": "member", "password": "A-strong-password-2026!"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)

    def test_duplicate_email_uses_generic_registration_error(self):
        User.objects.create_user(
            username="first",
            email="same@example.com",
            password="A-strong-password-2026!",
        )
        response = self.register("second", "SAME@example.com")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            response.data,
            {"non_field_errors": [
                "Impossible de créer ce compte avec ces informations. "
                "Vérifie les champs ou essaie de te connecter."
            ]},
        )

    def test_duplicate_username_uses_same_generic_registration_error(self):
        User.objects.create_user(
            username="taken",
            email="first@example.com",
            password="A-strong-password-2026!",
        )
        response = self.register("taken", "second@example.com")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            response.data,
            {"non_field_errors": [
                "Impossible de créer ce compte avec ces informations. "
                "Vérifie les champs ou essaie de te connecter."
            ]},
        )


class AuthenticationThrottleTests(APITestCase):
    @override_settings(
        REST_FRAMEWORK={
            "DEFAULT_THROTTLE_CLASSES": [
                "rest_framework.throttling.ScopedRateThrottle",
            ],
            "DEFAULT_THROTTLE_RATES": {"auth_register": "5/hour"},
        }
    )
    def test_registration_is_rate_limited(self):
        cache.clear()
        payload = {
            "username": "rate-limited",
            "email": "rate-limited@example.com",
            "password": "A-strong-password-2026!",
        }
        responses = [
            self.client.post("/api/v1/auth/register/", payload, format="json")
            for _ in range(6)
        ]
        self.assertEqual(responses[-1].status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        cache.clear()

    @override_settings(
        REST_FRAMEWORK={
            "DEFAULT_THROTTLE_CLASSES": [
                "rest_framework.throttling.ScopedRateThrottle",
            ],
            "DEFAULT_THROTTLE_RATES": {"auth_login": "10/minute"},
        }
    )
    def test_login_is_rate_limited(self):
        cache.clear()
        self.addCleanup(cache.clear)
        payload = {"username": "unknown", "password": "not-the-password"}
        responses = [
            self.client.post("/api/v1/auth/token/", payload, format="json")
            for _ in range(11)
        ]
        self.assertEqual(responses[-1].status_code, status.HTTP_429_TOO_MANY_REQUESTS)
