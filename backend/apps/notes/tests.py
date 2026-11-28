from rest_framework import status
from rest_framework.test import APITestCase

from apps.boxes.models import Box
from .models import Note


class NoteApiTests(APITestCase):
    def setUp(self):
        self.box = Box.objects.create(name="Study")

    def test_create_note_in_box(self):
        response = self.client.post(
            "/api/v1/notes/",
            {"box": self.box.id, "title": "Biology", "content": "Cell structure"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["title"], "Biology")
        self.assertEqual(response.data["box"], self.box.id)
        self.assertEqual(Note.objects.count(), 1)

    def test_list_notes_can_be_filtered_by_box(self):
        other_box = Box.objects.create(name="Personal")
        Note.objects.create(box=self.box, title="Revision")
        Note.objects.create(box=other_box, title="Journal")
        response = self.client.get(f"/api/v1/notes/?box={self.box.id}")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([item["title"] for item in response.data], ["Revision"])

    def test_update_note(self):
        note = Note.objects.create(box=self.box, title="Draft")
        response = self.client.patch(
            f"/api/v1/notes/{note.id}/",
            {"title": "Final", "content": "Ready"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["title"], "Final")
        self.assertEqual(response.data["content"], "Ready")

    def test_delete_note(self):
        note = Note.objects.create(box=self.box, title="Temporary")
        response = self.client.delete(f"/api/v1/notes/{note.id}/")
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Note.objects.exists())

    def test_box_deletion_removes_its_notes(self):
        Note.objects.create(box=self.box, title="Attached note")
        self.box.delete()
        self.assertFalse(Note.objects.exists())
