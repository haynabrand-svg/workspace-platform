from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()


class RegistrationApiTests(APITestCase):
    def test_register_creates_user_with_hashed_password(self):
        response = self.client.post(
            "/api/v1/auth/register/",
            {
                "username": "khadija",
                "email": "khadija@example.com",
                "password": "A-strong-password-2026!",
            },
            format="json",
        )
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

    def test_register_rejects_duplicate_email(self):
        User.objects.create_user(
            username="first",
            email="same@example.com",
            password="A-strong-password-2026!",
        )
        response = self.client.post(
            "/api/v1/auth/register/",
            {
                "username": "second",
                "email": "SAME@example.com",
                "password": "A-strong-password-2026!",
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
