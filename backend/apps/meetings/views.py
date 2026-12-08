import os
import uuid
from datetime import timedelta

from livekit import api
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.viewsets import ModelViewSet

from .models import MeetingRoom
from .serializers import MeetingRoomSerializer


class MeetingRoomViewSet(ModelViewSet):
    serializer_class = MeetingRoomSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "post", "head", "options"]

    def get_queryset(self):
        return MeetingRoom.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class MeetingTokenView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, room_id):
        room = MeetingRoom.objects.filter(pk=room_id).first()
        if room is None:
            return Response({"detail": "Meeting room not found."}, status=status.HTTP_404_NOT_FOUND)

        api_key = os.environ.get("LIVEKIT_API_KEY", "").strip()
        api_secret = os.environ.get("LIVEKIT_API_SECRET", "").strip()
        server_url = os.environ.get("LIVEKIT_URL", "").strip()
        if not all([api_key, api_secret, server_url]):
            return Response(
                {"detail": "Meeting Rooms are not configured yet. Add the LiveKit server credentials to the backend environment."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        is_host = room.owner_id == request.user.id
        identity = f"member-{request.user.pk}-{uuid.uuid4().hex}"
        display_name = (request.user.get_full_name() or request.user.get_username())[:64]
        token = (
            api.AccessToken(api_key, api_secret)
            .with_identity(identity)
            .with_name(display_name)
            .with_ttl(timedelta(hours=2))
            .with_grants(
                api.VideoGrants(
                    room_join=True,
                    room=room.room_name,
                    can_publish=True,
                    can_subscribe=True,
                    can_publish_data=True,
                    room_admin=is_host,
                )
            )
            .to_jwt()
        )
        return Response(
            {
                "server_url": server_url,
                "participant_token": token,
                "room_title": room.title,
            }
        )
