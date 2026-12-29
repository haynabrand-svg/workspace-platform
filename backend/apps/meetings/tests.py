import uuid
from datetime import timedelta
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient, APITestCase

from .models import MeetingInvitation, MeetingRoom
from .views import hash_invitation_token

User = get_user_model()


class MeetingRoomApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="host", password="Test-password-2026!")
        self.other = User.objects.create_user(username="guest", password="Test-password-2026!")
        self.client.force_authenticate(user=self.user)
        self.room = MeetingRoom.objects.create(owner=self.user, title="Planning")
        self.livekit_env = patch.dict("os.environ", {
            "LIVEKIT_API_KEY": "test-key",
            "LIVEKIT_API_SECRET": "test-secret",
            "LIVEKIT_URL": "wss://example.livekit.cloud",
        })
        self.livekit_env.start()
        self.addCleanup(self.livekit_env.stop)
        self.token_factory = patch("apps.meetings.views.api.AccessToken")
        self.mock_token = self.token_factory.start()
        self.addCleanup(self.token_factory.stop)
        chain = self.mock_token.return_value.with_identity.return_value.with_name.return_value.with_ttl.return_value.with_grants.return_value
        chain.to_jwt.return_value = "signed-token"

    def test_create_meeting_room(self):
        response = self.client.post("/api/v1/meetings/", {"title": "Weekly planning"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        room = MeetingRoom.objects.get(title="Weekly planning")
        self.assertEqual(room.owner, self.user)
        self.assertTrue(room.room_name.startswith("workspace-"))

    def test_list_only_returns_rooms_created_by_current_user(self):
        MeetingRoom.objects.create(owner=self.other, title="Private")
        response = self.client.get("/api/v1/meetings/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([item["title"] for item in response.data], ["Planning"])

    def test_owner_can_join_without_invitation_and_gets_admin_grant(self):
        response = self.client.post(f"/api/v1/meetings/{self.room.id}/token/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["participant_token"], "signed-token")
        grants = self.mock_token.return_value.with_identity.return_value.with_name.return_value.with_ttl.return_value.with_grants.call_args.args[0]
        self.assertTrue(grants.room_admin)

    def test_meeting_token_rejects_non_object_payload(self):
        self.client.force_authenticate(user=self.other)
        response = self.client.post(f"/api/v1/meetings/{self.room.id}/token/", ["bad"], format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(self.mock_token.call_count, 0)

    def test_guest_cannot_join_using_room_uuid_alone(self):
        self.client.force_authenticate(user=self.other)
        response = self.client.post(f"/api/v1/meetings/{self.room.id}/token/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(self.mock_token.call_count, 0)

    def test_guest_can_join_with_valid_invitation_but_is_not_host(self):
        raw_token = "valid-secret-invitation"
        MeetingInvitation.objects.create(
            room=self.room,
            created_by=self.user,
            token_hash=hash_invitation_token(raw_token),
            expires_at=timezone.now() + timedelta(days=1),
        )
        self.client.force_authenticate(user=self.other)
        response = self.client.post(
            f"/api/v1/meetings/{self.room.id}/token/",
            {"invitation_token": raw_token},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        grants = self.mock_token.return_value.with_identity.return_value.with_name.return_value.with_ttl.return_value.with_grants.call_args.args[0]
        self.assertFalse(grants.room_admin)

    def test_expired_invitation_is_rejected(self):
        raw_token = "expired-secret"
        MeetingInvitation.objects.create(
            room=self.room,
            created_by=self.user,
            token_hash=hash_invitation_token(raw_token),
            expires_at=timezone.now() - timedelta(seconds=1),
        )
        self.client.force_authenticate(user=self.other)
        response = self.client.post(f"/api/v1/meetings/{self.room.id}/token/", {"invitation_token": raw_token}, format="json")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_revoked_invitation_is_rejected(self):
        raw_token = "revoked-secret"
        MeetingInvitation.objects.create(
            room=self.room,
            created_by=self.user,
            token_hash=hash_invitation_token(raw_token),
            expires_at=timezone.now() + timedelta(days=1),
            revoked_at=timezone.now(),
        )
        self.client.force_authenticate(user=self.other)
        response = self.client.post(f"/api/v1/meetings/{self.room.id}/token/", {"invitation_token": raw_token}, format="json")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_owner_can_create_and_revoke_invitation(self):
        create = self.client.post(f"/api/v1/meetings/{self.room.id}/invitations/")
        self.assertEqual(create.status_code, status.HTTP_201_CREATED)
        invitation = MeetingInvitation.objects.get(id=create.data["id"])
        self.assertNotEqual(invitation.token_hash, create.data["token"])
        self.assertEqual(invitation.token_hash, hash_invitation_token(create.data["token"]))

        revoke = self.client.delete(f"/api/v1/meetings/{self.room.id}/invitations/{invitation.id}/")
        self.assertEqual(revoke.status_code, status.HTTP_204_NO_CONTENT)
        invitation.refresh_from_db()
        self.assertIsNotNone(invitation.revoked_at)

    def test_non_owner_cannot_create_or_revoke_invitations(self):
        self.client.force_authenticate(user=self.other)
        create = self.client.post(f"/api/v1/meetings/{self.room.id}/invitations/")
        self.assertEqual(create.status_code, status.HTTP_404_NOT_FOUND)
        invitation = MeetingInvitation.objects.create(
            room=self.room,
            created_by=self.user,
            token_hash=hash_invitation_token("private"),
            expires_at=timezone.now() + timedelta(days=1),
        )
        revoke = self.client.delete(f"/api/v1/meetings/{self.room.id}/invitations/{invitation.id}/")
        self.assertEqual(revoke.status_code, status.HTTP_404_NOT_FOUND)

    def test_invitation_list_is_owner_only(self):
        self.client.force_authenticate(user=self.other)
        response = self.client.get(f"/api/v1/meetings/{self.room.id}/invitations/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_token_for_unknown_room_returns_404(self):
        response = self.client.post(f"/api/v1/meetings/{uuid.uuid4()}/token/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_unauthenticated_users_cannot_create_rooms(self):
        client = APIClient()
        response = client.post("/api/v1/meetings/", {"title": "Private"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
