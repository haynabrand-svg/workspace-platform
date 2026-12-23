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
        Note.objects.create(owner=self.user, box=self.box, title="Revision")
        Note.objects.create(owner=self.other_user, box=self.other_box, title="Private journal")
        response = self.client.get("/api/v1/notes/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([item["title"] for item in response.data], ["Revision"])

    def test_list_notes_can_be_filtered_by_owned_box(self):
        Note.objects.create(owner=self.user, box=self.box, title="Revision")
        Note.objects.create(owner=self.other_user, box=self.other_box, title="Private journal")
        response = self.client.get(f"/api/v1/notes/?box={self.box.id}")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([item["title"] for item in response.data], ["Revision"])

    def test_user_cannot_read_another_users_note(self):
        note = Note.objects.create(owner=self.other_user, box=self.other_box, title="Private")
        response = self.client.get(f"/api/v1/notes/{note.id}/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_user_cannot_update_another_users_note(self):
        note = Note.objects.create(owner=self.other_user, box=self.other_box, title="Private")
        response = self.client.patch(
            f"/api/v1/notes/{note.id}/", {"title": "Stolen"}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        note.refresh_from_db()
        self.assertEqual(note.title, "Private")

    def test_user_cannot_delete_another_users_note(self):
        note = Note.objects.create(owner=self.other_user, box=self.other_box, title="Private")
        response = self.client.delete(f"/api/v1/notes/{note.id}/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertTrue(Note.objects.filter(pk=note.pk).exists())

    def test_unauthenticated_requests_are_rejected(self):
        unauthenticated_client = APIClient()
        response = unauthenticated_client.get("/api/v1/notes/")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_box_deletion_keeps_note_as_standalone(self):
        note = Note.objects.create(owner=self.user, box=self.box, title="Attached note")
        self.box.delete()
        note.refresh_from_db()
        self.assertIsNone(note.box_id)
        self.assertEqual(note.owner_id, self.user.id)

    def test_create_standalone_note(self):
        response = self.client.post(
            "/api/v1/notes/",
            {"title": "Quick thought", "content": "Remember this"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIsNone(response.data["box"])
        note = Note.objects.get(pk=response.data["id"])
        self.assertEqual(note.owner_id, self.user.id)

    def test_cannot_attach_note_to_another_users_box(self):
        response = self.client.post(
            "/api/v1/notes/",
            {"box": self.other_box.id, "title": "No access"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_standalone_notes_are_included_in_owner_library(self):
        Note.objects.create(owner=self.user, title="Standalone")
        Note.objects.create(owner=self.other_user, title="Other standalone")
        response = self.client.get("/api/v1/notes/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([item["title"] for item in response.data], ["Standalone"])

    def test_note_can_reference_an_owned_audio_recording(self):
        from apps.files.models import FileAsset

        audio = FileAsset.objects.create(
            owner=self.user,
            original_name="voice-note.webm",
            content_type="audio/webm",
            size=4,
            data=b"audio",
        )
        response = self.client.post(
            "/api/v1/notes/",
            {"title": "Voice capture", "content": "Transcribed words", "audio_file": audio.id},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["audio_file"], audio.id)

    def test_cannot_attach_another_users_audio_recording(self):
        from apps.files.models import FileAsset

        audio = FileAsset.objects.create(
            owner=self.other_user,
            original_name="private.webm",
            content_type="audio/webm",
            size=4,
            data=b"audio",
        )
        response = self.client.post(
            "/api/v1/notes/",
            {"title": "Intrusion", "audio_file": audio.id},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(Note.objects.filter(title="Intrusion").exists())

    def test_deleting_voice_note_also_deletes_its_recording(self):
        from apps.files.models import FileAsset

        audio = FileAsset.objects.create(
            owner=self.user,
            original_name="voice-note.webm",
            content_type="audio/webm",
            size=4,
            data=b"audio",
        )
        note = Note.objects.create(owner=self.user, title="Voice capture", audio_file=audio)
        response = self.client.delete(f"/api/v1/notes/{note.id}/")
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(FileAsset.objects.filter(pk=audio.pk).exists())


    def test_deleting_one_note_preserves_audio_used_by_another_note(self):
        from apps.files.models import FileAsset

        audio = FileAsset.objects.create(
            owner=self.user,
            original_name="shared-recording.webm",
            content_type="audio/webm",
            size=4,
            data=b"audio",
        )
        first = Note.objects.create(owner=self.user, title="First note", audio_file=audio)
        second = Note.objects.create(owner=self.user, title="Second note", audio_file=audio)

        response = self.client.delete(f"/api/v1/notes/{first.id}/")
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertTrue(FileAsset.objects.filter(pk=audio.pk).exists())
        second.refresh_from_db()
        self.assertEqual(second.audio_file_id, audio.id)


    def test_replacing_one_note_audio_preserves_audio_used_by_another_note(self):
        from apps.files.models import FileAsset

        original = FileAsset.objects.create(
            owner=self.user, original_name="original.webm", content_type="audio/webm",
            size=4, data=b"orig",
        )
        replacement = FileAsset.objects.create(
            owner=self.user, original_name="replacement.webm", content_type="audio/webm",
            size=4, data=b"new!",
        )
        first = Note.objects.create(owner=self.user, title="First note", audio_file=original)
        second = Note.objects.create(owner=self.user, title="Second note", audio_file=original)

        response = self.client.patch(
            f"/api/v1/notes/{first.id}/", {"audio_file": replacement.id}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(FileAsset.objects.filter(pk=original.pk).exists())
        second.refresh_from_db()
        self.assertEqual(second.audio_file_id, original.id)
