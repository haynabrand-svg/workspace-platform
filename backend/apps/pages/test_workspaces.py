from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from apps.boxes.models import Box
from apps.pages.models import Page
from apps.workspaces.models import Workspace, WorkspaceMembership

User = get_user_model()


class SharedPagePermissionTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(username="page-ws-owner", password="Test-password-2026!")
        self.member = User.objects.create_user(username="page-ws-member", password="Test-password-2026!")
        self.outsider = User.objects.create_user(username="page-ws-outsider", password="Test-password-2026!")
        self.workspace = Workspace.objects.create(name="Writing Club", created_by=self.owner)
        WorkspaceMembership.objects.create(workspace=self.workspace, user=self.owner, role="owner")
        WorkspaceMembership.objects.create(workspace=self.workspace, user=self.member, role="member")
        self.box = Box.objects.create(owner=self.owner, workspace=self.workspace, name="Shared writing")
        self.page = Page.objects.create(owner=self.owner, box=self.box, title="Shared draft")

    def test_member_can_read_and_create_pages_in_shared_box(self):
        self.client.force_authenticate(self.member)
        self.assertEqual(self.client.get(f"/api/v1/pages/{self.page.id}/").status_code, 200)
        created = self.client.post("/api/v1/pages/", {"box": self.box.id, "title": "Member draft"}, format="json")
        self.assertEqual(created.status_code, 201)

    def test_non_member_cannot_access_shared_page(self):
        self.client.force_authenticate(self.outsider)
        self.assertEqual(self.client.get(f"/api/v1/pages/{self.page.id}/").status_code, 404)
