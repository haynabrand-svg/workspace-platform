from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from apps.boxes.models import Box
from apps.notes.models import Note
from apps.workspaces.models import Workspace, WorkspaceMembership

User = get_user_model()


class SharedNotePermissionTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(username="note-owner", password="Test-password-2026!")
        self.member = User.objects.create_user(username="note-member", password="Test-password-2026!")
        self.outsider = User.objects.create_user(username="note-outsider", password="Test-password-2026!")
        self.workspace = Workspace.objects.create(name="Study Circle", created_by=self.owner)
        WorkspaceMembership.objects.create(workspace=self.workspace, user=self.owner, role="owner")
        WorkspaceMembership.objects.create(workspace=self.workspace, user=self.member, role="member")
        self.box = Box.objects.create(owner=self.owner, workspace=self.workspace, name="Shared notes")
        self.note = Note.objects.create(owner=self.owner, box=self.box, title="Shared outline", content="Group notes")

    def test_member_can_read_shared_note(self):
        self.client.force_authenticate(self.member)
        response = self.client.get(f"/api/v1/notes/{self.note.id}/")
        self.assertEqual(response.status_code, 200)

    def test_member_can_create_note_in_shared_box(self):
        self.client.force_authenticate(self.member)
        response = self.client.post("/api/v1/notes/", {"box": self.box.id, "title": "Member note"}, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(Note.objects.get(pk=response.data["id"]).owner, self.member)

    def test_non_member_cannot_read_or_create_shared_note(self):
        self.client.force_authenticate(self.outsider)
        self.assertEqual(self.client.get(f"/api/v1/notes/{self.note.id}/").status_code, 404)
        created = self.client.post("/api/v1/notes/", {"box": self.box.id, "title": "Intrusion"}, format="json")
        self.assertEqual(created.status_code, 400)
