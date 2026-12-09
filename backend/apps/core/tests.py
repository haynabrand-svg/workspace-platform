from django.contrib.auth import get_user_model
from django.test import SimpleTestCase
from rest_framework.test import APIClient, APITestCase

from apps.boxes.models import Box
from apps.notes.models import Note
from apps.pages.models import Page


class HealthCheckTests(SimpleTestCase):
    def test_health_endpoint_returns_ok(self):
        response = self.client.get("/api/v1/health/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json(),
            {"status": "ok", "service": "workspace-platform-api"},
        )

    def test_health_endpoint_rejects_post(self):
        response = self.client.post("/api/v1/health/")
        self.assertEqual(response.status_code, 405)


class OverviewEndpointTests(APITestCase):
    def setUp(self):
        user_model = get_user_model()
        self.user = user_model.objects.create_user(username="overview-user", password="test-password-123")
        self.other_user = user_model.objects.create_user(username="other-user", password="test-password-123")
        self.client.force_authenticate(self.user)

    def test_overview_returns_counts_and_only_recent_items(self):
        box = Box.objects.create(owner=self.user, name="Main Box")
        for index in range(6):
            Note.objects.create(owner=self.user, box=box, title=f"Note {index}", content="n" * 500)
            Page.objects.create(owner=self.user, box=box, title=f"Page {index}", content="p" * 500)

        response = self.client.get("/api/v1/overview/")

        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertEqual(payload["counts"], {"boxes": 1, "notes": 6, "pages": 6})
        self.assertEqual(len(payload["boxes"]), 1)
        self.assertEqual(len(payload["notes"]), 4)
        self.assertEqual(len(payload["pages"]), 4)
        self.assertLessEqual(len(payload["notes"][0]["content"]), 180)
        self.assertLessEqual(len(payload["pages"][0]["content"]), 180)

    def test_overview_only_includes_current_users_data(self):
        Box.objects.create(owner=self.other_user, name="Private Box")
        Note.objects.create(owner=self.other_user, title="Private Note")
        Page.objects.create(owner=self.other_user, title="Private Page")

        response = self.client.get("/api/v1/overview/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["counts"], {"boxes": 0, "notes": 0, "pages": 0})
        self.assertEqual(response.json()["boxes"], [])
        self.assertEqual(response.json()["notes"], [])
        self.assertEqual(response.json()["pages"], [])

    def test_overview_requires_authentication(self):
        unauthenticated_client = APIClient()

        response = unauthenticated_client.get("/api/v1/overview/")

        self.assertEqual(response.status_code, 401)
