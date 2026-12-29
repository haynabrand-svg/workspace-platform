from django.db.models import Q
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied
from apps.workspaces.models import WorkspaceMembership
from rest_framework.viewsets import ModelViewSet

from .models import Page
from .serializers import PageSerializer


class PageViewSet(ModelViewSet):
    serializer_class = PageSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = Page.objects.filter(
            Q(owner=self.request.user, box__workspace__isnull=True) | Q(box__workspace__memberships__user=self.request.user)
        ).select_related("box").distinct()
        box_id = self.request.query_params.get("box")
        if box_id:
            queryset = queryset.filter(box_id=box_id)
        return queryset

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    def perform_destroy(self, instance):
        if instance.box_id and instance.box.workspace_id and instance.owner_id != self.request.user.id:
            role = WorkspaceMembership.objects.filter(
                workspace_id=instance.box.workspace_id,
                user=self.request.user,
            ).values_list("role", flat=True).first()
            if role not in {WorkspaceMembership.OWNER, WorkspaceMembership.ADMIN}:
                raise PermissionDenied("Only the page author or a Workspace owner/admin can delete a shared page.")
        instance.delete()
