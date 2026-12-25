from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APIClient, APITestCase

from .models import Box

User = get_user_model()


class BoxApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="owner", password="Test-password-2026!")
        self.other_user = User.objects.create_user(username="other", password="Test-password-2026!")
        self.client.force_authenticate(user=self.user)

    def test_create_box_assigns_current_user_as_owner(self):
        response = self.client.post(
            "/api/v1/boxes/",
            {"name": "Study", "description": "University work", "color": "sage"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["name"], "Study")
        self.assertTrue(response.data["can_manage"])
        self.assertEqual(Box.objects.count(), 1)
        self.assertEqual(Box.objects.get().owner, self.user)

    def test_list_boxes_only_returns_current_users_boxes(self):
        Box.objects.create(owner=self.user, name="Projects")
        Box.objects.create(owner=self.other_user, name="Private")
        response = self.client.get("/api/v1/boxes/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([item["name"] for item in response.data], ["Projects"])

    def test_user_cannot_retrieve_another_users_box(self):
        box = Box.objects.create(owner=self.other_user, name="Private")
        response = self.client.get(f"/api/v1/boxes/{box.id}/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_user_cannot_update_another_users_box(self):
        box = Box.objects.create(owner=self.other_user, name="Private")
        response = self.client.patch(
            f"/api/v1/boxes/{box.id}/", {"name": "Stolen"}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        box.refresh_from_db()
        self.assertEqual(box.name, "Private")

    def test_user_cannot_delete_another_users_box(self):
        box = Box.objects.create(owner=self.other_user, name="Private")
        response = self.client.delete(f"/api/v1/boxes/{box.id}/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertTrue(Box.objects.filter(pk=box.pk).exists())

    def test_unauthenticated_requests_are_rejected(self):
        unauthenticated_client = APIClient()
        response = unauthenticated_client.get("/api/v1/boxes/")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


    def test_shared_box_creator_cannot_manage_without_admin_role(self):
        from apps.workspaces.models import Workspace, WorkspaceMembership

        workspace = Workspace.objects.create(name="Shared study", created_by=self.user)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.user, role=WorkspaceMembership.OWNER)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.other_user, role=WorkspaceMembership.MEMBER)
        box = Box.objects.create(owner=self.other_user, workspace=workspace, name="Team box")

        self.client.force_authenticate(self.other_user)
        detail = self.client.get(f"/api/v1/boxes/{box.id}/")
        self.assertEqual(detail.status_code, status.HTTP_200_OK)
        self.assertFalse(detail.data["can_manage"])
        listing = self.client.get("/api/v1/boxes/")
        self.assertFalse(next(item for item in listing.data if item["id"] == box.id)["can_manage"])
        self.assertEqual(
            self.client.patch(f"/api/v1/boxes/{box.id}/", {"name": "Changed"}, format="json").status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(self.client.delete(f"/api/v1/boxes/{box.id}/").status_code, status.HTTP_403_FORBIDDEN)
        box.refresh_from_db()
        self.assertEqual(box.name, "Team box")

        self.client.force_authenticate(self.user)
        detail = self.client.get(f"/api/v1/boxes/{box.id}/")
        self.assertTrue(detail.data["can_manage"])
        self.assertEqual(
            self.client.patch(f"/api/v1/boxes/{box.id}/", {"name": "Admin update"}, format="json").status_code,
            status.HTTP_200_OK,
        )


    def test_workspace_admin_cannot_move_box_into_another_workspace(self):
        from apps.workspaces.models import Workspace, WorkspaceMembership

        source = Workspace.objects.create(name="Source", created_by=self.user)
        destination_owner = User.objects.create_user(username="destination-owner", password="Test-password-2026!")
        destination = Workspace.objects.create(name="Destination", created_by=destination_owner)
        WorkspaceMembership.objects.create(workspace=source, user=self.user, role=WorkspaceMembership.ADMIN)
        WorkspaceMembership.objects.create(workspace=destination, user=destination_owner, role=WorkspaceMembership.OWNER)
        WorkspaceMembership.objects.create(workspace=destination, user=self.user, role=WorkspaceMembership.MEMBER)
        box = Box.objects.create(owner=self.user, workspace=source, name="Source box")

        response = self.client.patch(
            f"/api/v1/boxes/{box.id}/",
            {"workspace": destination.id},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        box.refresh_from_db()
        self.assertEqual(box.workspace_id, source.id)


    def test_only_workspace_owner_or_admin_can_create_shared_box(self):
        from apps.workspaces.models import Workspace, WorkspaceMembership

        workspace = Workspace.objects.create(name="Shared study", created_by=self.user)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.user, role=WorkspaceMembership.OWNER)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.other_user, role=WorkspaceMembership.MEMBER)

        self.client.force_authenticate(self.other_user)
        denied = self.client.post(
            "/api/v1/boxes/",
            {"name": "Member box", "workspace": workspace.id},
            format="json",
        )
        self.assertEqual(denied.status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(Box.objects.filter(workspace=workspace).exists())

        self.client.force_authenticate(self.user)
        allowed = self.client.post(
            "/api/v1/boxes/",
            {"name": "Admin box", "workspace": workspace.id},
            format="json",
        )
        self.assertEqual(allowed.status_code, status.HTTP_201_CREATED)
        self.assertTrue(allowed.data["can_manage"])
        self.assertEqual(Box.objects.filter(workspace=workspace).count(), 1)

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
