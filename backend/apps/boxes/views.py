from rest_framework.permissions import AllowAny
from rest_framework.viewsets import ModelViewSet

from .models import Box
from .serializers import BoxSerializer


class BoxViewSet(ModelViewSet):
    queryset = Box.objects.all()
    serializer_class = BoxSerializer
    permission_classes = [AllowAny]
