import hashlib
import math
import secrets
from datetime import timedelta

from django.db import transaction
from django.db.models import Count
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework.viewsets import ModelViewSet

from .models import Workspace, WorkspaceInvitation, WorkspaceMembership
from .serializers import WorkspaceSerializer


def digest_token(token):
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def membership_for(user, workspace):
    return WorkspaceMembership.objects.filter(user=user, workspace=workspace).first()


def can_manage(membership):
    return bool(membership and membership.role in {WorkspaceMembership.OWNER, WorkspaceMembership.ADMIN})


class WorkspaceViewSet(ModelViewSet):
    throttle_scope = "workspace_invitation"
    serializer_class = WorkspaceSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            Workspace.objects.filter(memberships__user=self.request.user)
            .annotate(member_count=Count("memberships", distinct=True))
            .distinct()
        )

    @transaction.atomic
    def perform_create(self, serializer):
        workspace = serializer.save(created_by=self.request.user)
        WorkspaceMembership.objects.create(
            workspace=workspace,
            user=self.request.user,
            role=WorkspaceMembership.OWNER,
        )

    def perform_update(self, serializer):
        membership = membership_for(self.request.user, self.get_object())
        if not can_manage(membership):
            raise PermissionDenied("Only workspace owners and admins can update this workspace.")
        serializer.save()

    def perform_destroy(self, instance):
        membership = membership_for(self.request.user, instance)
        if not membership or membership.role != WorkspaceMembership.OWNER:
            raise PermissionDenied("Only the workspace owner can delete this workspace.")
        instance.delete()

    @action(detail=True, methods=["get"], url_path="members")
    def members(self, request, pk=None):
        workspace = self.get_object()
        results = WorkspaceMembership.objects.filter(workspace=workspace).select_related("user")
        return Response([
            {
                "id": item.id,
                "user_id": item.user_id,
                "username": item.user.get_username(),
                "role": item.role,
                "joined_at": item.joined_at,
            }
            for item in results
        ])

    @action(detail=True, methods=["delete", "patch"], url_path=r"members/(?P<member_id>[^/.]+)")
    def remove_member(self, request, pk=None, member_id=None):
        workspace = self.get_object()
        actor = membership_for(request.user, workspace)
        target = get_object_or_404(WorkspaceMembership, pk=member_id, workspace=workspace)
        if not actor or actor.role not in {WorkspaceMembership.OWNER, WorkspaceMembership.ADMIN}:
            raise PermissionDenied("You cannot manage members in this workspace.")
        if request.method == "PATCH":
            if actor.role != WorkspaceMembership.OWNER:
                raise PermissionDenied("Only the workspace owner can change member roles.")
            role = request.data.get("role") if isinstance(request.data, dict) else None
            if role not in {WorkspaceMembership.ADMIN, WorkspaceMembership.MEMBER}:
                return Response({"detail": "Role must be admin or member."}, status=400)
            if target.role == WorkspaceMembership.OWNER:
                raise PermissionDenied("The workspace owner role cannot be changed here.")
            target.role = role
            target.save(update_fields=["role"])
            if role == WorkspaceMembership.MEMBER:
                WorkspaceInvitation.objects.filter(
                    workspace=workspace,
                    created_by=target.user,
                    accepted_at__isnull=True,
                    revoked_at__isnull=True,
                ).update(revoked_at=timezone.now())
            return Response({"id": target.id, "user_id": target.user_id, "username": target.user.get_username(), "role": target.role})
        if target.role == WorkspaceMembership.OWNER:
            raise PermissionDenied("The workspace owner cannot be removed.")
        if actor.role == WorkspaceMembership.ADMIN and target.role == WorkspaceMembership.ADMIN:
            raise PermissionDenied("Admins cannot remove another admin.")
        WorkspaceInvitation.objects.filter(
            workspace=workspace,
            created_by=target.user,
            accepted_at__isnull=True,
            revoked_at__isnull=True,
        ).update(revoked_at=timezone.now())
        target.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["delete"], url_path=r"invitations/(?P<invitation_id>[^/.]+)")
    def revoke_invitation(self, request, pk=None, invitation_id=None):
        workspace = self.get_object()
        actor = membership_for(request.user, workspace)
        if not can_manage(actor):
            raise PermissionDenied("Only workspace owners and admins can revoke invitations.")
        invitation = get_object_or_404(WorkspaceInvitation, pk=invitation_id, workspace=workspace)
        if invitation.accepted_at:
            return Response({"detail": "An accepted invitation cannot be revoked."}, status=409)
        if not invitation.revoked_at:
            invitation.revoked_at = timezone.now()
            invitation.save(update_fields=["revoked_at"])
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["post"], url_path="invitations", throttle_classes=[ScopedRateThrottle])
    def create_invitation(self, request, pk=None):
        workspace = self.get_object()
        actor = membership_for(request.user, workspace)
        if not can_manage(actor):
            raise PermissionDenied("Only workspace owners and admins can invite members.")

        if not isinstance(request.data, dict):
            return Response({"detail": "Invitation options must be a JSON object."}, status=400)

        try:
            days = int(request.data.get("expires_in_days", 7))
        except (TypeError, ValueError):
            return Response({"detail": "expires_in_days must be an integer from 1 to 14."}, status=400)
        if days < 1 or days > 14:
            return Response({"detail": "expires_in_days must be between 1 and 14."}, status=400)

        raw_token = secrets.token_urlsafe(32)
        invitation = WorkspaceInvitation.objects.create(
            workspace=workspace,
            created_by=request.user,
            token_digest=digest_token(raw_token),
            expires_at=timezone.now() + timedelta(days=days),
        )
        return Response(
            {
                "id": invitation.id,
                "token": raw_token,
                "expires_at": invitation.expires_at,
                "join_path": f"/join/{raw_token}",
                "detail": "Copy this invitation link and share it with the intended members. The token is shown only once.",
            },
            status=status.HTTP_201_CREATED,
        )


class AcceptWorkspaceInvitationView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "workspace_invitation_accept"

    @transaction.atomic
    def post(self, request):
        token = request.data.get("token") if isinstance(request.data, dict) else None
        if not isinstance(token, str) or len(token) < 20 or len(token) > 200:
            return Response({"detail": "A valid invitation token is required."}, status=400)

        invitation = (
            WorkspaceInvitation.objects.select_for_update()
            .select_related("workspace")
            .filter(token_digest=digest_token(token))
            .first()
        )
        if not invitation:
            return Response({"detail": "This invitation is invalid or no longer available."}, status=404)
        if invitation.revoked_at:
            return Response({"detail": "This invitation has been revoked."}, status=410)
        if invitation.accepted_at:
            return Response({"detail": "This invitation has already been used."}, status=410)
        if invitation.expires_at <= timezone.now():
            return Response({"detail": "This invitation has expired."}, status=410)

        membership, created = WorkspaceMembership.objects.get_or_create(
            workspace=invitation.workspace,
            user=request.user,
            defaults={"role": WorkspaceMembership.MEMBER},
        )
        invitation.accepted_by = request.user
        invitation.accepted_at = timezone.now()
        invitation.save(update_fields=["accepted_by", "accepted_at"])
        return Response(
            {
                "workspace_id": invitation.workspace_id,
                "workspace_name": invitation.workspace.name,
                "role": membership.role,
                "already_member": not created,
            }
        )


class StudioBoardListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        from .models import StudioBoard
        from django.db.models import Q
        boards = StudioBoard.objects.filter(
            Q(owner=request.user, workspace__isnull=True) | Q(workspace__memberships__user=request.user)
        ).select_related("owner", "workspace").distinct()
        return Response([self.serialize(board) for board in boards])

    def post(self, request):
        from .models import StudioBoard
        data = request.data if isinstance(request.data, dict) else {}
        title = data.get("title", "Untitled board")
        if not isinstance(title, str) or not title.strip() or len(title.strip()) > 140:
            return Response({"detail": "Board title must be between 1 and 140 characters."}, status=400)
        workspace_id = data.get("workspace")
        workspace = None
        if workspace_id not in (None, ""):
            workspace = get_object_or_404(Workspace, pk=workspace_id, memberships__user=request.user)
        board = StudioBoard.objects.create(owner=request.user, workspace=workspace, title=title.strip(), content={"items": []})
        return Response(self.serialize(board), status=201)

    @staticmethod
    def serialize(board):
        return {"id": board.id, "title": board.title, "workspace": board.workspace_id,
                "workspace_name": board.workspace.name if board.workspace_id else None,
                "owner": board.owner.get_username(), "content": board.content, "version": board.version, "slides": board.slides,
                "created_at": board.created_at, "updated_at": board.updated_at}


class StudioBoardDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get_board(self, request, pk, for_update=False):
        from .models import StudioBoard
        from django.db.models import Q
        queryset = StudioBoard.objects.filter(
            Q(owner=request.user, workspace__isnull=True) | Q(workspace__memberships__user=request.user)
        ).distinct()
        if for_update:
            queryset = queryset.select_for_update()
        return get_object_or_404(queryset, pk=pk)

    def get(self, request, pk):
        return Response(StudioBoardListCreateView.serialize(self.get_board(request, pk)))

    @transaction.atomic
    def patch(self, request, pk):
        if not isinstance(request.data, dict):
            return Response({"detail": "Board updates must be sent as a JSON object."}, status=400)
        board = self.get_board(request, pk, for_update=True)
        expected_version = request.data.get("expected_version")
        if expected_version is not None and expected_version != board.version:
            return Response(
                {"detail": "This board was updated by another member. Reload the latest version before saving.", "current_version": board.version},
                status=status.HTTP_409_CONFLICT,
            )
        # get_board() already restricts access to the personal-board owner or a current workspace member.
        # All members may contribute; only the owner may delete the board.
        data = request.data if isinstance(request.data, dict) else {}
        if "title" in data:
            title = data["title"]
            if not isinstance(title, str) or not title.strip() or len(title.strip()) > 140:
                return Response({"detail": "Board title must be between 1 and 140 characters."}, status=400)
            board.title = title.strip()
        if "content" in data:
            content = data["content"]
            if not isinstance(content, dict) or not isinstance(content.get("items", []), list):
                return Response({"detail": "Board content must contain an items list."}, status=400)
            items = content.get("items", [])
            if len(items) > 200:
                return Response({"detail": "A board can contain at most 200 objects."}, status=400)
            allowed = {"note", "text", "rect", "circle", "line"}
            for item in items:
                if not isinstance(item, dict) or item.get("type") not in allowed:
                    return Response({"detail": "The board contains an unsupported object."}, status=400)
                for key in ("x", "y", "width", "height"):
                    value = item.get(key, 0)
                    if not isinstance(value, (int, float)) or isinstance(value, bool) or not math.isfinite(value) or abs(value) > 5000:
                        return Response({"detail": "Object coordinates must be finite numbers within the canvas bounds."}, status=400)
                if len(str(item.get("text", ""))) > 2000:
                    return Response({"detail": "Text objects are limited to 2,000 characters."}, status=400)
            board.content = {"items": items}
        if "slides" in data:
            slides = data["slides"]
            if not isinstance(slides, list) or len(slides) > 40:
                return Response({"detail": "A presentation can contain at most 40 slides."}, status=400)
            for slide in slides:
                if not isinstance(slide, dict):
                    return Response({"detail": "Each slide must be an object."}, status=400)
                if any(not isinstance(slide.get(field, ""), str) or len(slide.get(field, "")) > 5000 for field in ("title", "body", "notes")):
                    return Response({"detail": "Slide text fields must be text and limited to 5,000 characters."}, status=400)
                if not isinstance(slide.get("id"), str) or len(slide["id"]) > 80:
                    return Response({"detail": "Each slide needs a valid identifier."}, status=400)
            board.slides = slides
        board.version += 1
        board.save()
        return Response(StudioBoardListCreateView.serialize(board))

    def delete(self, request, pk):
        board = self.get_board(request, pk)
        if board.owner_id != request.user.id:
            raise PermissionDenied("Only the board owner can delete this board.")
        board.delete()
        return Response(status=204)
