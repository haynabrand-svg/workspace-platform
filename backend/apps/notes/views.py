from django.db.models import Q
from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import ModelViewSet

from apps.files.models import FileAsset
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

    def perform_update(self, serializer):
        previous_audio_id = serializer.instance.audio_file_id
        updated = serializer.save()
        if previous_audio_id and previous_audio_id != updated.audio_file_id:
            FileAsset.objects.filter(pk=previous_audio_id, owner=self.request.user).delete()

    def perform_destroy(self, instance):
        audio_id = instance.audio_file_id
        instance.delete()
        if audio_id:
            FileAsset.objects.filter(pk=audio_id, owner=self.request.user).delete()
