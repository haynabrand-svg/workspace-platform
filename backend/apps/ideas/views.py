from django.db import transaction
from django.db.models import Count
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from apps.projects.models import Project, Task
from apps.workspaces.models import Workspace, WorkspaceMembership
from .models import Idea, IdeaComment
from .serializers import IdeaCommentSerializer, IdeaSerializer


def membership_for(user, workspace_id):
    return WorkspaceMembership.objects.filter(workspace_id=workspace_id, user=user).first()


class IdeaViewSet(ModelViewSet):
    serializer_class = IdeaSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Idea.objects.filter(
            workspace__memberships__user=self.request.user,
            workspace_id=self.kwargs["workspace_id"],
        ).select_related("author", "decision_by", "linked_task").prefetch_related("comments__author").annotate(
            comment_count=Count("comments", distinct=True)
        ).distinct()

    def _workspace(self):
        workspace = get_object_or_404(Workspace, pk=self.kwargs["workspace_id"])
        if not membership_for(self.request.user, workspace.id):
            raise PermissionDenied("You must be a member of this Workspace.")
        return workspace

    def list(self, request, *args, **kwargs):
        self._workspace()
        return super().list(request, *args, **kwargs)

    def create(self, request, *args, **kwargs):
        workspace = self._workspace()
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(workspace=workspace, author=request.user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    def _can_decide(self, idea):
        membership = membership_for(self.request.user, idea.workspace_id)
        if not membership or membership.role not in {WorkspaceMembership.OWNER, WorkspaceMembership.ADMIN}:
            raise PermissionDenied("Only Workspace owners and admins can record a decision.")

    def perform_update(self, serializer):
        idea = self.get_object()
        if idea.author_id != self.request.user.id or idea.status not in {Idea.PROPOSED, Idea.DISCUSSING, Idea.CHANGES_REQUESTED}:
            raise PermissionDenied("You can only edit your own idea while it is under discussion.")
        serializer.save()

    def perform_destroy(self, instance):
        self._can_decide(instance)
        instance.delete()

    @action(detail=True, methods=["post"])
    def decide(self, request, workspace_id=None, pk=None):
        idea = self.get_object()
        self._can_decide(idea)
        if idea.status == Idea.CONVERTED:
            raise ValidationError({"status": "A converted idea cannot be changed."})
        new_status = request.data.get("status")
        allowed = {Idea.DISCUSSING, Idea.ACCEPTED, Idea.CHANGES_REQUESTED, Idea.DECLINED}
        if new_status not in allowed:
            raise ValidationError({"status": "Choose discussing, accepted, changes_requested or declined."})
        idea.status = new_status
        idea.decision_note = str(request.data.get("decision_note", "")).strip()[:1000]
        idea.decision_by = request.user
        idea.decision_at = timezone.now()
        idea.save(update_fields=["status", "decision_note", "decision_by", "decision_at", "updated_at"])
        return Response(self.get_serializer(idea).data)

    @action(detail=True, methods=["get", "post"])
    def comments(self, request, workspace_id=None, pk=None):
        idea = self.get_object()
        if request.method == "GET":
            return Response(IdeaCommentSerializer(idea.comments.select_related("author"), many=True).data)
        serializer = IdeaCommentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        comment = serializer.save(idea=idea, author=request.user)
        return Response(IdeaCommentSerializer(comment).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def convert(self, request, workspace_id=None, pk=None):
        idea = self.get_object()
        if idea.status != Idea.ACCEPTED:
            raise ValidationError({"status": "Only accepted ideas can become tasks."})
        membership = membership_for(request.user, idea.workspace_id)
        if (
            not membership
            or (
                membership.role == WorkspaceMembership.MEMBER
                and not idea.workspace.members_can_manage_tasks
            )
        ):
            raise PermissionDenied("The Workspace owner or admin has disabled task management for members.")
        if idea.linked_task_id:
            raise ValidationError({"detail": "This idea has already been converted."})
        project_id = request.data.get("project")
        project = get_object_or_404(Project, pk=project_id, workspace_id=idea.workspace_id)
        assignee_id = request.data.get("assignee")
        assignee = None
        if assignee_id not in (None, ""):
            assignee = get_object_or_404(
                WorkspaceMembership, workspace_id=idea.workspace_id, user_id=assignee_id
            ).user
        task = Task.objects.create(
            project=project,
            assignee=assignee,
            title=idea.title,
            description=idea.description,
        )
        idea.linked_task = task
        idea.status = Idea.CONVERTED
        idea.save(update_fields=["linked_task", "status", "updated_at"])
        return Response({"idea": self.get_serializer(idea).data, "task_id": task.id}, status=status.HTTP_201_CREATED)
