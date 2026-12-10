from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import ModelViewSet
from .models import Page
from .serializers import PageSerializer

class PageViewSet(ModelViewSet):
    serializer_class = PageSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = Page.objects.filter(owner=self.request.user).select_related("box")
        box_id = self.request.query_params.get("box")
        if box_id:
            queryset = queryset.filter(box_id=box_id)
        return queryset

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)
