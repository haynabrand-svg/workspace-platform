from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from apps.boxes.models import Box
from apps.workspaces.models import Workspace, WorkspaceMembership

User = get_user_model()


class SharedBoxPermissionTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(username="box-owner", password="Test-password-2026!")
        self.member = User.objects.create_user(username="box-member", password="Test-password-2026!")
        self.outsider = User.objects.create_user(username="box-outsider", password="Test-password-2026!")
        self.workspace = Workspace.objects.create(name="Student Society", created_by=self.owner)
        WorkspaceMembership.objects.create(workspace=self.workspace, user=self.owner, role="owner")
        WorkspaceMembership.objects.create(workspace=self.workspace, user=self.member, role="member")
        self.box = Box.objects.create(owner=self.owner, workspace=self.workspace, name="Shared resources")

    def test_workspace_member_can_list_and_retrieve_shared_box(self):
        self.client.force_authenticate(self.member)
        listed = self.client.get("/api/v1/boxes/")
        self.assertEqual(listed.status_code, 200)
        self.assertTrue(any(item["id"] == self.box.id for item in listed.data))
        detail = self.client.get(f"/api/v1/boxes/{self.box.id}/")
        self.assertEqual(detail.status_code, 200)

    def test_non_member_cannot_access_shared_box(self):
        self.client.force_authenticate(self.outsider)
        response = self.client.get(f"/api/v1/boxes/{self.box.id}/")
        self.assertEqual(response.status_code, 404)

    def test_regular_member_cannot_edit_shared_box(self):
        self.client.force_authenticate(self.member)
        response = self.client.patch(f"/api/v1/boxes/{self.box.id}/", {"name": "Changed"}, format="json")
        self.assertEqual(response.status_code, 403)

    def test_workspace_member_can_create_shared_box(self):
        self.client.force_authenticate(self.member)
        response = self.client.post("/api/v1/boxes/", {"name": "Member resources", "workspace": self.workspace.id}, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertFalse(response.data["can_manage"])
        created = Box.objects.get(pk=response.data["id"])
        self.assertEqual(created.owner, self.member)
        self.assertEqual(created.workspace, self.workspace)

    def test_non_member_cannot_create_box_in_workspace(self):
        self.client.force_authenticate(self.outsider)
        response = self.client.post("/api/v1/boxes/", {"name": "Intrusion", "workspace": self.workspace.id}, format="json")
        self.assertEqual(response.status_code, 400)
