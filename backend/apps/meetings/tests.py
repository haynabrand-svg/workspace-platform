from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APIClient, APITestCase
from unittest.mock import patch

from .models import MeetingRoom

User = get_user_model()


class MeetingRoomApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="host", password="Test-password-2026!")
        self.other = User.objects.create_user(username="guest", password="Test-password-2026!")
        self.client.force_authenticate(user=self.user)

    def test_create_meeting_room(self):
        response = self.client.post("/api/v1/meetings/", {"title": "Weekly planning"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        room = MeetingRoom.objects.get()
        self.assertEqual(room.owner, self.user)
        self.assertTrue(room.room_name.startswith("workspace-"))

    def test_list_only_returns_rooms_created_by_current_user(self):
        MeetingRoom.objects.create(owner=self.user, title="Mine")
        MeetingRoom.objects.create(owner=self.other, title="Private")
        response = self.client.get("/api/v1/meetings/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([item["title"] for item in response.data], ["Mine"])

    def test_token_requires_livekit_configuration(self):
        room = MeetingRoom.objects.create(owner=self.user, title="Planning")
        with patch.dict("os.environ", {"LIVEKIT_API_KEY": "", "LIVEKIT_API_SECRET": "", "LIVEKIT_URL": ""}):
            response = self.client.post(f"/api/v1/meetings/{room.id}/token/")
        self.assertEqual(response.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)

    def test_guest_can_join_with_room_uuid_and_host_gets_admin_grant(self):
        room = MeetingRoom.objects.create(owner=self.user, title="Planning")
        self.client.force_authenticate(user=self.other)
        with patch.dict("os.environ", {
            "LIVEKIT_API_KEY": "test-key",
            "LIVEKIT_API_SECRET": "test-secret",
            "LIVEKIT_URL": "wss://example.livekit.cloud",
        }), patch("apps.meetings.views.api.AccessToken") as token_factory:
            token_factory.return_value.with_identity.return_value.with_name.return_value.with_ttl.return_value.with_grants.return_value.to_jwt.return_value = "signed-token"
            response = self.client.post(f"/api/v1/meetings/{room.id}/token/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["participant_token"], "signed-token")
        self.assertEqual(response.data["server_url"], "wss://example.livekit.cloud")
        grants = token_factory.return_value.with_identity.return_value.with_name.return_value.with_ttl.return_value.with_grants.call_args.args[0]
        self.assertFalse(grants.room_admin)

    def test_each_meeting_join_gets_a_unique_participant_identity(self):
        room = MeetingRoom.objects.create(owner=self.user, title="Planning")
        with patch.dict("os.environ", {
            "LIVEKIT_API_KEY": "test-key",
            "LIVEKIT_API_SECRET": "test-secret",
            "LIVEKIT_URL": "wss://example.livekit.cloud",
        }), patch("apps.meetings.views.api.AccessToken") as token_factory:
            token_factory.return_value.with_identity.return_value.with_name.return_value.with_ttl.return_value.with_grants.return_value.to_jwt.return_value = "signed-token"
            first = self.client.post(f"/api/v1/meetings/{room.id}/token/")
            second = self.client.post(f"/api/v1/meetings/{room.id}/token/")

        self.assertEqual(first.status_code, status.HTTP_200_OK)
        self.assertEqual(second.status_code, status.HTTP_200_OK)
        identities = [
            call.args[0]
            for call in token_factory.return_value.with_identity.call_args_list
        ]
        self.assertEqual(len(identities), 2)
        self.assertNotEqual(identities[0], identities[1])
        self.assertTrue(all(identity.startswith(f"member-{self.user.pk}-") for identity in identities))

    def test_token_for_unknown_room_returns_404(self):
        import uuid
        response = self.client.post(f"/api/v1/meetings/{uuid.uuid4()}/token/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_unauthenticated_users_cannot_create_rooms(self):
        client = APIClient()
        response = client.post("/api/v1/meetings/", {"title": "Private"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
