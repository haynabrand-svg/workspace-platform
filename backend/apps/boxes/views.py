from django.db.models import Q
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import ModelViewSet

from apps.workspaces.models import WorkspaceMembership
from .models import Box
from .serializers import BoxSerializer


class BoxViewSet(ModelViewSet):
    serializer_class = BoxSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Box.objects.filter(
            Q(owner=self.request.user, workspace__isnull=True) | Q(workspace__memberships__user=self.request.user)
        ).distinct()

    def perform_create(self, serializer):
        workspace = serializer.validated_data.get("workspace")
        if workspace:
            role = WorkspaceMembership.objects.filter(
                workspace=workspace, user=self.request.user
            ).values_list("role", flat=True).first()
            if role not in {WorkspaceMembership.OWNER, WorkspaceMembership.ADMIN}:
                raise PermissionDenied("Only workspace owners and admins can create shared Boxes.")
        serializer.save(owner=self.request.user)

    def _ensure_can_manage(self, box):
        if box.workspace_id is None:
            if box.owner_id != self.request.user.id:
                raise PermissionDenied("You cannot manage this Box.")
            return
        role = WorkspaceMembership.objects.filter(
            workspace_id=box.workspace_id, user=self.request.user
        ).values_list("role", flat=True).first()
        if role not in {WorkspaceMembership.OWNER, WorkspaceMembership.ADMIN}:
            raise PermissionDenied("Only workspace owners and admins can manage shared Boxes.")

    def perform_update(self, serializer):
        self._ensure_can_manage(self.get_object())
        serializer.save()

    def perform_destroy(self, instance):
        self._ensure_can_manage(instance)
        instance.delete()
