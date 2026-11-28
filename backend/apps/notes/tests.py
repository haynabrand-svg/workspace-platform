from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APIClient, APITestCase

from apps.boxes.models import Box
from .models import Note

User = get_user_model()


class NoteApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="owner", password="Test-password-2026!")
        self.other_user = User.objects.create_user(username="other", password="Test-password-2026!")
        self.box = Box.objects.create(owner=self.user, name="Study")
        self.other_box = Box.objects.create(owner=self.other_user, name="Private")
        self.client.force_authenticate(user=self.user)

    def test_create_note_in_owned_box(self):
        response = self.client.post(
            "/api/v1/notes/",
            {"box": self.box.id, "title": "Biology", "content": "Cell structure"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["title"], "Biology")
        self.assertEqual(response.data["box"], self.box.id)
        self.assertEqual(Note.objects.count(), 1)

    def test_cannot_create_note_in_another_users_box(self):
        response = self.client.post(
            "/api/v1/notes/",
            {"box": self.other_box.id, "title": "Intrusion", "content": "No access"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(Note.objects.exists())

    def test_list_notes_only_returns_notes_from_owned_boxes(self):
        Note.objects.create(box=self.box, title="Revision")
        Note.objects.create(box=self.other_box, title="Private journal")
        response = self.client.get("/api/v1/notes/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([item["title"] for item in response.data], ["Revision"])

    def test_list_notes_can_be_filtered_by_owned_box(self):
        Note.objects.create(box=self.box, title="Revision")
        Note.objects.create(box=self.other_box, title="Private journal")
        response = self.client.get(f"/api/v1/notes/?box={self.box.id}")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([item["title"] for item in response.data], ["Revision"])

    def test_user_cannot_read_another_users_note(self):
        note = Note.objects.create(box=self.other_box, title="Private")
        response = self.client.get(f"/api/v1/notes/{note.id}/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_user_cannot_update_another_users_note(self):
        note = Note.objects.create(box=self.other_box, title="Private")
        response = self.client.patch(
            f"/api/v1/notes/{note.id}/", {"title": "Stolen"}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        note.refresh_from_db()
        self.assertEqual(note.title, "Private")

    def test_user_cannot_delete_another_users_note(self):
        note = Note.objects.create(box=self.other_box, title="Private")
        response = self.client.delete(f"/api/v1/notes/{note.id}/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertTrue(Note.objects.filter(pk=note.pk).exists())

    def test_unauthenticated_requests_are_rejected(self):
        unauthenticated_client = APIClient()
        response = unauthenticated_client.get("/api/v1/notes/")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_box_deletion_removes_its_notes(self):
        Note.objects.create(box=self.box, title="Attached note")
        self.box.delete()
        self.assertFalse(Note.objects.exists())
