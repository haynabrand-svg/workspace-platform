from rest_framework import status
from rest_framework.test import APITestCase

from .models import Box


class BoxApiTests(APITestCase):
    def test_create_box(self):
        response = self.client.post(
            "/api/v1/boxes/",
            {"name": "Study", "description": "University work", "color": "sage"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["name"], "Study")
        self.assertEqual(Box.objects.count(), 1)

    def test_list_boxes(self):
        Box.objects.create(name="Projects")
        response = self.client.get("/api/v1/boxes/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)

    def test_update_box(self):
        box = Box.objects.create(name="Old name")
        response = self.client.patch(
            f"/api/v1/boxes/{box.id}/",
            {"name": "New name"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["name"], "New name")

    def test_delete_box(self):
        box = Box.objects.create(name="Temporary")
        response = self.client.delete(f"/api/v1/boxes/{box.id}/")
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Box.objects.exists())

    def test_create_box_rejects_unsupported_color(self):
        response = self.client.post(
            "/api/v1/boxes/",
            {"name": "Study", "color": "neon"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(Box.objects.exists())

    def test_create_box_accepts_supported_color(self):
        response = self.client.post(
            "/api/v1/boxes/",
            {"name": "Creative", "color": "lavender"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["color"], "lavender")
