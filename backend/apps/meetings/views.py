import hashlib
import os
import secrets
import uuid
from datetime import timedelta

from django.utils import timezone
from livekit import api
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.viewsets import ModelViewSet

from .models import MeetingInvitation, MeetingRoom
from .serializers import MeetingRoomSerializer


def hash_invitation_token(token):
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


class MeetingRoomViewSet(ModelViewSet):
    serializer_class = MeetingRoomSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "post", "head", "options"]

    def get_queryset(self):
        return MeetingRoom.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class MeetingInvitationListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get_room(self, request, room_id):
        return MeetingRoom.objects.filter(pk=room_id, owner=request.user).first()

    def get(self, request, room_id):
        room = self.get_room(request, room_id)
        if room is None:
            return Response({"detail": "Meeting room not found."}, status=status.HTTP_404_NOT_FOUND)
        invitations = room.invitations.filter(revoked_at__isnull=True, expires_at__gt=timezone.now())
        return Response([
            {
                "id": str(invitation.id),
                "created_at": invitation.created_at,
                "expires_at": invitation.expires_at,
            }
            for invitation in invitations
        ])

    def post(self, request, room_id):
        room = self.get_room(request, room_id)
        if room is None:
            return Response({"detail": "Meeting room not found."}, status=status.HTTP_404_NOT_FOUND)

        raw_token = secrets.token_urlsafe(32)
        invitation = MeetingInvitation.objects.create(
            room=room,
            created_by=request.user,
            token_hash=hash_invitation_token(raw_token),
            expires_at=timezone.now() + timedelta(days=7),
        )
        return Response(
            {
                "id": str(invitation.id),
                "token": raw_token,
                "expires_at": invitation.expires_at,
            },
            status=status.HTTP_201_CREATED,
        )


class MeetingInvitationRevokeView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, room_id, invitation_id):
        invitation = MeetingInvitation.objects.filter(
            id=invitation_id,
            room_id=room_id,
            room__owner=request.user,
            revoked_at__isnull=True,
        ).first()
        if invitation is None:
            return Response({"detail": "Invitation not found."}, status=status.HTTP_404_NOT_FOUND)
        invitation.revoked_at = timezone.now()
        invitation.save(update_fields=["revoked_at"])
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeetingTokenView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, room_id):
        if not isinstance(request.data, dict):
            return Response({"detail": "Meeting access must be requested with a JSON object."}, status=400)
        room = MeetingRoom.objects.filter(pk=room_id).first()
        if room is None:
            return Response({"detail": "Meeting room not found."}, status=status.HTTP_404_NOT_FOUND)

        is_host = room.owner_id == request.user.id
        if not is_host:
            raw_token = request.data.get("invitation_token", "")
            if not isinstance(raw_token, str) or not raw_token:
                return Response({"detail": "A valid meeting invitation is required."}, status=status.HTTP_404_NOT_FOUND)
            invitation = MeetingInvitation.objects.filter(
                room=room,
                token_hash=hash_invitation_token(raw_token),
                revoked_at__isnull=True,
                expires_at__gt=timezone.now(),
            ).first()
            if invitation is None:
                return Response({"detail": "This meeting invitation is invalid or has expired."}, status=status.HTTP_404_NOT_FOUND)

        api_key = os.environ.get("LIVEKIT_API_KEY", "").strip()
        api_secret = os.environ.get("LIVEKIT_API_SECRET", "").strip()
        server_url = os.environ.get("LIVEKIT_URL", "").strip()
        if not all([api_key, api_secret, server_url]):
            return Response(
                {"detail": "Meeting Rooms are not configured yet. Add the LiveKit server credentials to the backend environment."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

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
