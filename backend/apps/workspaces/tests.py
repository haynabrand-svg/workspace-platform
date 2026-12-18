from datetime import timedelta

from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient, APITestCase

from .models import Workspace, WorkspaceInvitation, WorkspaceMembership
from .views import digest_token

User = get_user_model()


class WorkspaceApiTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(username="owner", password="Test-password-2026!")
        self.member = User.objects.create_user(username="member", password="Test-password-2026!")
        self.outsider = User.objects.create_user(username="outsider", password="Test-password-2026!")
        self.client.force_authenticate(self.owner)

    def create_workspace(self):
        response = self.client.post(
            "/api/v1/workspaces/",
            {"name": "Climate Action Club", "description": "Student community project"},
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        return response.data["id"]

    def test_create_workspace_adds_creator_as_owner(self):
        workspace_id = self.create_workspace()
        workspace = Workspace.objects.get(pk=workspace_id)
        membership = WorkspaceMembership.objects.get(workspace=workspace, user=self.owner)
        self.assertEqual(membership.role, WorkspaceMembership.OWNER)

    def test_user_only_sees_workspaces_they_belong_to(self):
        own_id = self.create_workspace()
        private = Workspace.objects.create(name="Private group", created_by=self.outsider)
        WorkspaceMembership.objects.create(workspace=private, user=self.outsider, role=WorkspaceMembership.OWNER)
        response = self.client.get("/api/v1/workspaces/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual([item["id"] for item in response.data], [own_id])

    def test_non_member_cannot_retrieve_workspace(self):
        workspace_id = self.create_workspace()
        self.client.force_authenticate(self.outsider)
        response = self.client.get(f"/api/v1/workspaces/{workspace_id}/")
        self.assertEqual(response.status_code, 404)

    def test_member_can_view_member_list_without_exposing_email(self):
        workspace_id = self.create_workspace()
        workspace = Workspace.objects.get(pk=workspace_id)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.member)
        response = self.client.get(f"/api/v1/workspaces/{workspace_id}/members/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 2)
        self.assertNotIn("email", response.data[0])

    def test_member_cannot_update_workspace(self):
        workspace_id = self.create_workspace()
        WorkspaceMembership.objects.create(workspace_id=workspace_id, user=self.member)
        self.client.force_authenticate(self.member)
        response = self.client.patch(f"/api/v1/workspaces/{workspace_id}/", {"name": "Hijacked"}, format="json")
        self.assertEqual(response.status_code, 403)

    def test_member_cannot_create_invitation(self):
        workspace_id = self.create_workspace()
        WorkspaceMembership.objects.create(workspace_id=workspace_id, user=self.member)
        self.client.force_authenticate(self.member)
        response = self.client.post(f"/api/v1/workspaces/{workspace_id}/invitations/", {}, format="json")
        self.assertEqual(response.status_code, 403)

    def test_owner_can_create_invitation_and_member_can_accept_once(self):
        workspace_id = self.create_workspace()
        response = self.client.post(f"/api/v1/workspaces/{workspace_id}/invitations/", {}, format="json")
        self.assertEqual(response.status_code, 201)
        token = response.data["token"]
        invitation = WorkspaceInvitation.objects.get(workspace_id=workspace_id)
        self.assertEqual(invitation.token_digest, digest_token(token))
        self.assertNotEqual(invitation.token_digest, token)

        self.client.force_authenticate(self.member)
        accepted = self.client.post("/api/v1/workspaces/invitations/accept/", {"token": token}, format="json")
        self.assertEqual(accepted.status_code, 200)
        self.assertEqual(accepted.data["role"], WorkspaceMembership.MEMBER)
        self.assertTrue(WorkspaceMembership.objects.filter(workspace_id=workspace_id, user=self.member).exists())

        replay = self.client.post("/api/v1/workspaces/invitations/accept/", {"token": token}, format="json")
        self.assertEqual(replay.status_code, 410)

    def test_invalid_invitation_is_rejected(self):
        self.create_workspace()
        self.client.force_authenticate(self.member)
        response = self.client.post("/api/v1/workspaces/invitations/accept/", {"token": "not-a-real-token"}, format="json")
        self.assertEqual(response.status_code, 404)

    def test_expired_invitation_is_rejected(self):
        workspace_id = self.create_workspace()
        token = "expired-invite-token-with-enough-length"
        invitation = WorkspaceInvitation.objects.create(
            workspace_id=workspace_id,
            created_by=self.owner,
            token_digest=digest_token(token),
            expires_at=timezone.now() - timedelta(minutes=1),
        )
        self.client.force_authenticate(self.member)
        response = self.client.post("/api/v1/workspaces/invitations/accept/", {"token": token}, format="json")
        self.assertEqual(response.status_code, 410)
        self.assertFalse(WorkspaceMembership.objects.filter(workspace_id=workspace_id, user=self.member).exists())

    def test_owner_can_revoke_invitation(self):
        workspace_id = self.create_workspace()
        created = self.client.post(f"/api/v1/workspaces/{workspace_id}/invitations/", {}, format="json")
        response = self.client.delete(f"/api/v1/workspaces/{workspace_id}/invitations/{created.data['id']}/")
        self.assertEqual(response.status_code, 204)
        self.client.force_authenticate(self.member)
        accepted = self.client.post("/api/v1/workspaces/invitations/accept/", {"token": created.data["token"]}, format="json")
        self.assertEqual(accepted.status_code, 410)

    def test_owner_can_promote_member_to_admin(self):
        workspace_id = self.create_workspace()
        workspace = Workspace.objects.get(pk=workspace_id)
        membership = WorkspaceMembership.objects.create(workspace=workspace, user=self.member)
        response = self.client.patch(
            f"/api/v1/workspaces/{workspace_id}/members/{membership.id}/",
            {"role": WorkspaceMembership.ADMIN},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        membership.refresh_from_db()
        self.assertEqual(membership.role, WorkspaceMembership.ADMIN)

    def test_admin_cannot_change_member_roles(self):
        workspace_id = self.create_workspace()
        workspace = Workspace.objects.get(pk=workspace_id)
        admin = User.objects.create_user(username="admin", password="Test-password-2026!")
        WorkspaceMembership.objects.create(workspace=workspace, user=admin, role=WorkspaceMembership.ADMIN)
        membership = WorkspaceMembership.objects.create(workspace=workspace, user=self.member)
        self.client.force_authenticate(admin)
        response = self.client.patch(
            f"/api/v1/workspaces/{workspace_id}/members/{membership.id}/",
            {"role": WorkspaceMembership.ADMIN},
            format="json",
        )
        self.assertEqual(response.status_code, 403)

    def test_unauthenticated_users_cannot_list_workspaces(self):
        self.client.force_authenticate(user=None)
        response = self.client.get("/api/v1/workspaces/")
        self.assertEqual(response.status_code, 401)
