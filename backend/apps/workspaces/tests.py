from datetime import timedelta

from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient, APITestCase

from .models import StudioBoard, Workspace, WorkspaceInvitation, WorkspaceMembership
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
        response = self.client.post("/api/v1/workspaces/invitations/accept/", {"token": "not-a-real-invitation-token"}, format="json")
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

    def test_removing_admin_revokes_their_pending_invitations(self):
        workspace_id = self.create_workspace()
        workspace = Workspace.objects.get(pk=workspace_id)
        admin = User.objects.create_user(username="revoked-admin", password="Test-password-2026!")
        membership = WorkspaceMembership.objects.create(
            workspace=workspace, user=admin, role=WorkspaceMembership.ADMIN
        )
        self.client.force_authenticate(admin)
        invitation = self.client.post(f"/api/v1/workspaces/{workspace_id}/invitations/", {}, format="json")
        self.assertEqual(invitation.status_code, 201)

        self.client.force_authenticate(self.owner)
        removed = self.client.delete(f"/api/v1/workspaces/{workspace_id}/members/{membership.id}/")
        self.assertEqual(removed.status_code, 204)

        self.client.force_authenticate(self.member)
        rejected = self.client.post(
            "/api/v1/workspaces/invitations/accept/",
            {"token": invitation.data["token"]},
            format="json",
        )
        self.assertEqual(rejected.status_code, 410)

    def test_demoting_admin_revokes_their_pending_invitations(self):
        workspace_id = self.create_workspace()
        workspace = Workspace.objects.get(pk=workspace_id)
        admin = User.objects.create_user(username="demoted-admin", password="Test-password-2026!")
        membership = WorkspaceMembership.objects.create(
            workspace=workspace, user=admin, role=WorkspaceMembership.ADMIN
        )
        self.client.force_authenticate(admin)
        invitation = self.client.post(f"/api/v1/workspaces/{workspace_id}/invitations/", {}, format="json")
        self.assertEqual(invitation.status_code, 201)

        self.client.force_authenticate(self.owner)
        demoted = self.client.patch(
            f"/api/v1/workspaces/{workspace_id}/members/{membership.id}/",
            {"role": WorkspaceMembership.MEMBER},
            format="json",
        )
        self.assertEqual(demoted.status_code, 200)

        self.client.force_authenticate(self.member)
        rejected = self.client.post(
            "/api/v1/workspaces/invitations/accept/",
            {"token": invitation.data["token"]},
            format="json",
        )
        self.assertEqual(rejected.status_code, 410)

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
        response = APIClient().get("/api/v1/workspaces/")
        self.assertEqual(response.status_code, 401)


class DesignDocumentApiTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(username="design-owner", password="Test-password-2026!")
        self.member = User.objects.create_user(username="design-member", password="Test-password-2026!")
        self.workspace = Workspace.objects.create(name="Design workspace", created_by=self.owner)
        WorkspaceMembership.objects.create(workspace=self.workspace, user=self.owner, role=WorkspaceMembership.OWNER)
        self.membership = WorkspaceMembership.objects.create(workspace=self.workspace, user=self.member)
        self.client.force_authenticate(self.owner)

    def test_design_patch_rejects_non_object_payload(self):
        from .models import DesignDocument

        document = DesignDocument.objects.create(
            owner=self.owner,
            title="Valid design",
            pages=[{"id": "page-1", "background": "#ffffff", "elements": []}],
        )
        response = self.client.patch(f"/api/v1/designs/{document.id}/", ["bad"], format="json")
        self.assertEqual(response.status_code, 400)

    def test_removed_creator_loses_access_to_their_shared_design(self):
        from .models import DesignDocument

        document = DesignDocument.objects.create(
            owner=self.member,
            workspace=self.workspace,
            title="Member's shared design",
            pages=[{"id": "page-1", "background": "#ffffff", "elements": []}],
        )
        removed = self.client.delete(
            f"/api/v1/workspaces/{self.workspace.id}/members/{self.membership.id}/"
        )
        self.assertEqual(removed.status_code, 204)

        self.client.force_authenticate(self.member)
        listed = self.client.get("/api/v1/designs/")
        self.assertEqual(listed.status_code, 200)
        self.assertEqual(listed.data, [])
        self.assertEqual(self.client.get(f"/api/v1/designs/{document.id}/").status_code, 404)
        self.assertEqual(
            self.client.patch(
                f"/api/v1/designs/{document.id}/",
                {"title": "Still mine?"},
                format="json",
            ).status_code,
            404,
        )

        # The document remains available to current Workspace members.
        self.client.force_authenticate(self.owner)
        self.assertEqual(self.client.get(f"/api/v1/designs/{document.id}/").status_code, 200)


class StudioBoardApiTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(username="studio-owner", password="Test-password-2026!")
        self.member = User.objects.create_user(username="studio-member", password="Test-password-2026!")
        self.outsider = User.objects.create_user(username="studio-outsider", password="Test-password-2026!")
        self.workspace = Workspace.objects.create(name="Design Lab", created_by=self.owner)
        WorkspaceMembership.objects.create(workspace=self.workspace, user=self.owner, role=WorkspaceMembership.OWNER)
        self.client.force_authenticate(self.owner)

    def test_user_can_create_and_list_private_board(self):
        created = self.client.post("/api/v1/workspaces/studio/boards/", {"title": "My map"}, format="json")
        self.assertEqual(created.status_code, 201)
        self.assertEqual(created.data["title"], "My map")
        self.assertEqual(created.data["content"], {"items": []})
        listed = self.client.get("/api/v1/workspaces/studio/boards/")
        self.assertEqual([board["id"] for board in listed.data], [created.data["id"]])

    def test_workspace_member_can_access_and_edit_shared_board(self):
        board = StudioBoard.objects.create(owner=self.owner, workspace=self.workspace, title="Team map", content={"items": []})
        WorkspaceMembership.objects.create(workspace=self.workspace, user=self.member)
        self.client.force_authenticate(self.member)
        opened = self.client.get(f"/api/v1/workspaces/studio/boards/{board.id}/")
        self.assertEqual(opened.status_code, 200)
        updated = self.client.patch(
            f"/api/v1/workspaces/studio/boards/{board.id}/",
            {"content": {"items": [{"id": "n1", "type": "note", "x": 20, "y": 30, "width": 180, "height": 120, "text": "Team idea"}]}, "expected_version": 1},
            format="json",
        )
        self.assertEqual(updated.status_code, 200)
        board.refresh_from_db()
        self.assertEqual(board.content["items"][0]["text"], "Team idea")


    def test_removed_member_loses_access_to_their_shared_board(self):
        membership = WorkspaceMembership.objects.create(workspace=self.workspace, user=self.member)
        board = StudioBoard.objects.create(
            owner=self.member,
            workspace=self.workspace,
            title="Member's shared board",
        )

        removed = self.client.delete(
            f"/api/v1/workspaces/{self.workspace.id}/members/{membership.id}/"
        )
        self.assertEqual(removed.status_code, 204)

        self.client.force_authenticate(self.member)
        listed = self.client.get("/api/v1/workspaces/studio/boards/")
        self.assertEqual(listed.status_code, 200)
        self.assertEqual(listed.data, [])
        self.assertEqual(
            self.client.get(f"/api/v1/workspaces/studio/boards/{board.id}/").status_code,
            404,
        )
        self.assertEqual(
            self.client.patch(
                f"/api/v1/workspaces/studio/boards/{board.id}/",
                {"title": "Still mine?"},
                format="json",
            ).status_code,
            404,
        )

        # Removing the creator must not delete the shared work for current members.
        self.client.force_authenticate(self.owner)
        self.assertEqual(
            self.client.get(f"/api/v1/workspaces/studio/boards/{board.id}/").status_code,
            200,
        )

    def test_outsider_cannot_read_shared_board(self):
        board = StudioBoard.objects.create(owner=self.owner, workspace=self.workspace, title="Private team board")
        self.client.force_authenticate(self.outsider)
        response = self.client.get(f"/api/v1/workspaces/studio/boards/{board.id}/")
        self.assertEqual(response.status_code, 404)

    def test_workspace_member_cannot_delete_board_owned_by_another_member(self):
        board = StudioBoard.objects.create(owner=self.owner, workspace=self.workspace, title="Team board")
        WorkspaceMembership.objects.create(workspace=self.workspace, user=self.member)
        self.client.force_authenticate(self.member)
        response = self.client.delete(f"/api/v1/workspaces/studio/boards/{board.id}/")
        self.assertEqual(response.status_code, 403)

    def test_board_patch_rejects_non_object_payload(self):
        board = StudioBoard.objects.create(owner=self.owner, title="Valid board")
        response = self.client.patch(f"/api/v1/workspaces/studio/boards/{board.id}/", ["bad"], format="json")
        self.assertEqual(response.status_code, 400)

    def test_board_rejects_unsupported_or_excessive_objects(self):
        board = StudioBoard.objects.create(owner=self.owner, title="Validated board")
        invalid = self.client.patch(
            f"/api/v1/workspaces/studio/boards/{board.id}/",
            {"content": {"items": [{"id": "bad", "type": "script", "x": 0, "y": 0, "width": 10, "height": 10}]}},
            format="json",
        )
        self.assertEqual(invalid.status_code, 400)
        excessive = self.client.patch(
            f"/api/v1/workspaces/studio/boards/{board.id}/",
            {"content": {"items": [{"id": str(i), "type": "note", "x": 0, "y": 0, "width": 10, "height": 10} for i in range(201)]}},
            format="json",
        )
        self.assertEqual(excessive.status_code, 400)


    def test_stale_board_revision_is_rejected_without_overwriting(self):
        board = StudioBoard.objects.create(owner=self.owner, title="Versioned board", content={"items": []}, version=3)
        response = self.client.patch(
            f"/api/v1/workspaces/studio/boards/{board.id}/",
            {"content": {"items": [{"id": "n1", "type": "note", "x": 1, "y": 2, "width": 100, "height": 80}]}, "expected_version": 2},
            format="json",
        )
        self.assertEqual(response.status_code, 409)
        board.refresh_from_db()
        self.assertEqual(board.version, 3)
        self.assertEqual(board.content, {"items": []})


    def test_presentation_slides_are_saved_and_validated(self):
        board = StudioBoard.objects.create(owner=self.owner, title="Presentation")
        slide = {"id": "slide-1", "title": "Sourcea", "body": "Our water project", "notes": "Explain the impact metrics"}
        response = self.client.patch(
            f"/api/v1/workspaces/studio/boards/{board.id}/",
            {"slides": [slide], "expected_version": 1},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["slides"], [slide])
        invalid = self.client.patch(
            f"/api/v1/workspaces/studio/boards/{board.id}/",
            {"slides": [{"id": "slide-2", "title": "x" * 5001}], "expected_version": 2},
            format="json",
        )
        self.assertEqual(invalid.status_code, 400)
