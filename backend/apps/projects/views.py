from django.db.models import Count, Q
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import ModelViewSet

from apps.workspaces.models import Workspace, WorkspaceMembership
from .models import Project, Task
from .serializers import ProjectSerializer, TaskSerializer


class ProjectViewSet(ModelViewSet):
    serializer_class = ProjectSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Project.objects.filter(
            Q(owner=self.request.user, workspace__isnull=True) | Q(workspace__memberships__user=self.request.user)
        ).select_related("box", "workspace").annotate(
            task_count=Count("tasks", distinct=True),
            completed_task_count=Count("tasks", filter=Q(tasks__status="done"), distinct=True),
        ).prefetch_related("tasks__assignee").distinct()

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    def _ensure_can_manage(self, project):
        if project.workspace_id is None:
            if project.owner_id != self.request.user.id:
                raise PermissionDenied("You cannot manage this project.")
            return
        role = WorkspaceMembership.objects.filter(
            workspace_id=project.workspace_id, user=self.request.user
        ).values_list("role", flat=True).first()
        if role not in {WorkspaceMembership.OWNER, WorkspaceMembership.ADMIN}:
            raise PermissionDenied("Only workspace owners and admins can manage shared projects.")

    def perform_update(self, serializer):
        self._ensure_can_manage(self.get_object())
        serializer.save()

    def perform_destroy(self, instance):
        self._ensure_can_manage(instance)
        instance.delete()


class TaskViewSet(ModelViewSet):
    serializer_class = TaskSerializer
    permission_classes = [IsAuthenticated]

    def _ensure_can_manage_task(self, project):
        if project.workspace_id is None:
            if project.owner_id == self.request.user.id:
                return
            raise PermissionDenied("You cannot manage this task.")
        membership = WorkspaceMembership.objects.filter(
            workspace_id=project.workspace_id, user=self.request.user
        ).select_related("workspace").first()
        if not membership:
            raise PermissionDenied("You are not a member of this Workspace.")
        if membership.role in {WorkspaceMembership.OWNER, WorkspaceMembership.ADMIN}:
            return
        workspace = Workspace.objects.get(pk=project.workspace_id)
        if not workspace.members_can_manage_tasks:
            raise PermissionDenied("The Workspace owner or admin has disabled task management for members.")

    def perform_create(self, serializer):
        self._ensure_can_manage_task(serializer.validated_data["project"])
        serializer.save()

    def perform_update(self, serializer):
        self._ensure_can_manage_task(serializer.instance.project)
        serializer.save()

    def perform_destroy(self, instance):
        self._ensure_can_manage_task(instance.project)
        instance.delete()

    def get_queryset(self):
        return Task.objects.filter(
            Q(project__owner=self.request.user, project__workspace__isnull=True) | Q(project__workspace__memberships__user=self.request.user)
        ).select_related("project", "parent", "assignee").distinct()
