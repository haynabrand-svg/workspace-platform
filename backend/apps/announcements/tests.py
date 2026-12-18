from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from .models import AnnouncementPreference, ReleaseAnnouncement

User = get_user_model()


class AnnouncementAdminApiTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser(
            username="admin", email="admin@example.com", password="A-strong-password-2026!"
        )
        self.member = User.objects.create_user(
            username="member", email="member@example.com", password="A-strong-password-2026!"
        )
        self.payload = {
            "subject": "Workspace update",
            "message": "We have improved Notes.",
            "release_date": "2026-12-20",
        }

    def test_regular_user_cannot_list_or_create_announcements(self):
        self.client.force_authenticate(self.member)
        self.assertEqual(self.client.get("/api/v1/announcements/").status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.post("/api/v1/announcements/", self.payload, format="json").status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_can_create_and_list_draft_but_delivery_is_disabled(self):
        self.client.force_authenticate(self.admin)
        created = self.client.post("/api/v1/announcements/", self.payload, format="json")
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)
        self.assertEqual(created.data["status"], "draft")
        listing = self.client.get("/api/v1/announcements/")
        self.assertEqual(listing.status_code, status.HTTP_200_OK)
        self.assertFalse(listing.data["delivery_enabled"])
        self.assertEqual(len(listing.data["results"]), 1)

    def test_admin_can_edit_a_draft(self):
        item = ReleaseAnnouncement.objects.create(created_by=self.admin, **{
            "subject": self.payload["subject"],
            "message": self.payload["message"],
            "release_date": None,
        })
        self.client.force_authenticate(self.admin)
        response = self.client.patch(
            f"/api/v1/announcements/{item.pk}/",
            {"subject": "Updated release", "message": "New details", "release_date": None},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["subject"], "Updated release")

    def test_invalid_payload_is_rejected(self):
        self.client.force_authenticate(self.admin)
        response = self.client.post("/api/v1/announcements/", ["not", "an", "object"], format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_user_can_opt_in_and_out_of_product_updates(self):
        self.client.force_authenticate(self.member)
        url = "/api/v1/announcements/preferences/"
        initial = self.client.get(url)
        self.assertEqual(initial.status_code, status.HTTP_200_OK)
        self.assertFalse(initial.data["product_updates_opt_in"])
        self.assertFalse(initial.data["email_verified"])
        enabled = self.client.put(url, {"product_updates_opt_in": True}, format="json")
        self.assertEqual(enabled.status_code, status.HTTP_200_OK)
        self.assertTrue(enabled.data["product_updates_opt_in"])
        preference = AnnouncementPreference.objects.get(owner=self.member)
        self.assertIsNotNone(preference.opted_in_at)
        disabled = self.client.put(url, {"product_updates_opt_in": False}, format="json")
        self.assertEqual(disabled.status_code, status.HTTP_200_OK)
        self.assertFalse(disabled.data["product_updates_opt_in"])
        self.assertIsNone(preference.__class__.objects.get(pk=preference.pk).opted_in_at)

    def test_invalid_announcement_preference_payload_is_rejected(self):
        self.client.force_authenticate(self.member)
        response = self.client.put(
            "/api/v1/announcements/preferences/",
            {"product_updates_opt_in": "yes"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
