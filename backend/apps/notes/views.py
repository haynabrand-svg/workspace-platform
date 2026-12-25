from django.db.models import Q
from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import ModelViewSet

from apps.files.models import FileAsset
from apps.workspaces.models import WorkspaceMembership
from rest_framework.exceptions import PermissionDenied
from .models import Note
from .serializers import NoteSerializer


class NoteViewSet(ModelViewSet):
    serializer_class = NoteSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = Note.objects.select_related("box", "audio_file").filter(
            Q(owner=self.request.user, box__workspace__isnull=True) | Q(box__workspace__memberships__user=self.request.user)
        ).distinct()
        box_id = self.request.query_params.get("box")
        if box_id:
            queryset = queryset.filter(box_id=box_id)
        return queryset

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    def _delete_audio_if_unreferenced(self, audio_id):
        if audio_id and not Note.objects.filter(audio_file_id=audio_id).exists():
            FileAsset.objects.filter(
                pk=audio_id,
                owner=self.request.user,
                box__isnull=True,
                project__isnull=True,
            ).delete()

    def perform_update(self, serializer):
        previous_audio_id = serializer.instance.audio_file_id
        updated = serializer.save()
        if previous_audio_id and previous_audio_id != updated.audio_file_id:
            self._delete_audio_if_unreferenced(previous_audio_id)

    def perform_destroy(self, instance):
        if instance.box_id and instance.box.workspace_id and instance.owner_id != self.request.user.id:
            role = WorkspaceMembership.objects.filter(
                workspace_id=instance.box.workspace_id,
                user=self.request.user,
            ).values_list("role", flat=True).first()
            if role not in {WorkspaceMembership.OWNER, WorkspaceMembership.ADMIN}:
                raise PermissionDenied("Only the note author or a Workspace owner/admin can delete a shared note.")
        audio_id = instance.audio_file_id
        instance.delete()
        self._delete_audio_if_unreferenced(audio_id)
