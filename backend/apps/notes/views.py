from rest_framework.permissions import AllowAny
from rest_framework.viewsets import ModelViewSet

from .models import Note
from .serializers import NoteSerializer


class NoteViewSet(ModelViewSet):
    serializer_class = NoteSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = Note.objects.select_related("box").all()
        box_id = self.request.query_params.get("box")
        if box_id:
            queryset = queryset.filter(box_id=box_id)
        return queryset
