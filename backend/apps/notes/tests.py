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

    def test_note_content_is_limited_to_100000_characters(self):
        response = self.client.post(
            "/api/v1/notes/",
            {"title": "Oversized note", "content": "x" * 100001},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(Note.objects.filter(title="Oversized note").exists())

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


    def test_shared_box_audio_can_be_private_or_shared_by_note_owner(self):
        from apps.files.models import FileAsset
        from apps.workspaces.models import Workspace, WorkspaceMembership

        workspace = Workspace.objects.create(name="Voice sharing", created_by=self.other_user)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.other_user, role=WorkspaceMembership.OWNER)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.user, role=WorkspaceMembership.MEMBER)
        shared_box = Box.objects.create(owner=self.other_user, workspace=workspace, name="Team Box")
        private_audio = FileAsset.objects.create(
            owner=self.other_user, original_name="private.webm", content_type="audio/webm", size=5, data=b"priv!"
        )
        shared_audio = FileAsset.objects.create(
            owner=self.other_user, original_name="shared.webm", content_type="audio/webm", size=6, data=b"share!"
        )
        private_note = Note.objects.create(
            owner=self.other_user, box=shared_box, audio_file=private_audio, title="Private audio"
        )
        shared_note = Note.objects.create(
            owner=self.other_user, box=shared_box, audio_file=shared_audio,
            audio_visibility=Note.AUDIO_SHARED, title="Shared audio",
        )

        private_detail = self.client.get(f"/api/v1/notes/{private_note.id}/")
        self.assertEqual(private_detail.status_code, status.HTTP_200_OK)
        self.assertIsNone(private_detail.data["audio_file"])
        self.assertEqual(
            self.client.get(f"/api/v1/files/{private_audio.id}/preview/").status_code,
            status.HTTP_404_NOT_FOUND,
        )

        shared_detail = self.client.get(f"/api/v1/notes/{shared_note.id}/")
        self.assertEqual(shared_detail.status_code, status.HTTP_200_OK)
        self.assertEqual(shared_detail.data["audio_file"], shared_audio.id)
        preview = self.client.get(f"/api/v1/files/{shared_audio.id}/preview/")
        self.assertEqual(preview.status_code, status.HTTP_200_OK)
        self.assertEqual(b"".join(preview.streaming_content), b"share!")

    def test_workspace_collaborator_cannot_move_another_authors_note(self):
        from apps.workspaces.models import Workspace, WorkspaceMembership

        workspace = Workspace.objects.create(name="Shared note location", created_by=self.other_user)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.other_user, role=WorkspaceMembership.OWNER)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.user, role=WorkspaceMembership.MEMBER)
        shared_box = Box.objects.create(owner=self.other_user, workspace=workspace, name="Shared")
        private_box = Box.objects.create(owner=self.user, name="My private box")
        note = Note.objects.create(owner=self.other_user, box=shared_box, title="Team note")

        response = self.client.patch(
            f"/api/v1/notes/{note.id}/",
            {"box": private_box.id, "content": "Updated collaborative content"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        note.refresh_from_db()
        self.assertEqual(note.box_id, shared_box.id)
        self.assertEqual(note.content, "Updated collaborative content")
        self.assertEqual(
            self.client.get(f"/api/v1/notes/{note.id}/").status_code,
            status.HTTP_200_OK,
        )

    def test_collaborator_cannot_delete_another_authors_shared_note(self):
        from apps.workspaces.models import Workspace, WorkspaceMembership

        workspace = Workspace.objects.create(name="Shared note deletion", created_by=self.other_user)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.other_user, role=WorkspaceMembership.OWNER)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.user, role=WorkspaceMembership.MEMBER)
        shared_box = Box.objects.create(owner=self.other_user, workspace=workspace, name="Shared")
        note = Note.objects.create(owner=self.other_user, box=shared_box, title="Author's note")

        detail = self.client.get(f"/api/v1/notes/{note.id}/")
        self.assertEqual(detail.status_code, status.HTTP_200_OK)
        self.assertFalse(detail.data["can_manage_audio"])
        self.assertFalse(detail.data["can_manage_location"])
        self.assertFalse(detail.data["can_delete"])
        denied = self.client.delete(f"/api/v1/notes/{note.id}/")
        self.assertEqual(denied.status_code, status.HTTP_403_FORBIDDEN)
        self.assertTrue(Note.objects.filter(pk=note.pk).exists())

        self.client.force_authenticate(self.other_user)
        author_detail = self.client.get(f"/api/v1/notes/{note.id}/")
        self.assertTrue(author_detail.data["can_manage_audio"])
        self.assertTrue(author_detail.data["can_manage_location"])
        self.assertTrue(author_detail.data["can_delete"])
        allowed = self.client.delete(f"/api/v1/notes/{note.id}/")
        self.assertEqual(allowed.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Note.objects.filter(pk=note.pk).exists())

    def test_workspace_admin_can_delete_another_members_shared_note(self):
        from apps.workspaces.models import Workspace, WorkspaceMembership

        admin = User.objects.create_user(username="note-admin", password="Test-password-2026!")
        workspace = Workspace.objects.create(name="Admin note moderation", created_by=self.other_user)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.other_user, role=WorkspaceMembership.OWNER)
        WorkspaceMembership.objects.create(workspace=workspace, user=admin, role=WorkspaceMembership.ADMIN)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.user, role=WorkspaceMembership.MEMBER)
        shared_box = Box.objects.create(owner=self.other_user, workspace=workspace, name="Shared")
        note = Note.objects.create(owner=self.other_user, box=shared_box, title="Moderated note")

        self.client.force_authenticate(admin)
        detail = self.client.get(f"/api/v1/notes/{note.id}/")
        self.assertTrue(detail.data["can_delete"])
        response = self.client.delete(f"/api/v1/notes/{note.id}/")
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)

    def test_audio_sharing_requires_shared_box_and_note_owner(self):
        from apps.files.models import FileAsset
        from apps.workspaces.models import Workspace, WorkspaceMembership

        audio = FileAsset.objects.create(
            owner=self.user, original_name="voice.webm", content_type="audio/webm", size=5, data=b"audio"
        )
        invalid = self.client.post(
            "/api/v1/notes/",
            {"title": "Private note", "audio_file": audio.id, "audio_visibility": "shared"},
            format="json",
        )
        self.assertEqual(invalid.status_code, status.HTTP_400_BAD_REQUEST)

        workspace = Workspace.objects.create(name="Owner-only audio setting", created_by=self.user)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.user, role=WorkspaceMembership.OWNER)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.other_user, role=WorkspaceMembership.MEMBER)
        shared_box = Box.objects.create(owner=self.user, workspace=workspace, name="Shared Box")
        note = Note.objects.create(owner=self.user, box=shared_box, audio_file=audio)
        owner_update = self.client.patch(
            f"/api/v1/notes/{note.id}/",
            {"audio_visibility": "shared"},
            format="json",
        )
        self.assertEqual(owner_update.status_code, status.HTTP_200_OK)
        self.assertEqual(owner_update.data["audio_visibility"], Note.AUDIO_SHARED)

        self.client.force_authenticate(self.other_user)
        denied = self.client.patch(
            f"/api/v1/notes/{note.id}/",
            {"audio_visibility": "private"},
            format="json",
        )
        self.assertEqual(denied.status_code, status.HTTP_200_OK)
        self.assertFalse(denied.data["can_manage_audio"])
        note.refresh_from_db()
        self.assertEqual(note.audio_visibility, Note.AUDIO_SHARED)
        self.assertEqual(note.audio_file_id, audio.id)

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



    def test_removing_note_preserves_audio_also_linked_to_a_box(self):
        from apps.boxes.models import Box
        from apps.files.models import FileAsset

        box = Box.objects.create(owner=self.user, name="Audio archive")
        audio = FileAsset.objects.create(
            owner=self.user,
            box=box,
            original_name="archived.webm",
            content_type="audio/webm",
            size=5,
            data=b"audio",
        )
        note = Note.objects.create(
            owner=self.user,
            title="Archived recording",
            box=box,
            audio_file=audio,
        )

        response = self.client.delete(f"/api/v1/notes/{note.id}/")
        self.assertEqual(response.status_code, 204)
        self.assertTrue(FileAsset.objects.filter(pk=audio.pk).exists())
        self.assertEqual(FileAsset.objects.get(pk=audio.pk).box_id, box.id)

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
