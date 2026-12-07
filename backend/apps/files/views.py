from django.http import HttpResponse
from django.utils.text import get_valid_filename
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet
from .models import FileAsset, FileFolder
from .serializers import FileAssetSerializer, FileFolderSerializer


class FileFolderViewSet(ModelViewSet):
    serializer_class = FileFolderSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return FileFolder.objects.filter(owner=self.request.user).select_related("parent")

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class FileAssetViewSet(ModelViewSet):
    serializer_class = FileAssetSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "post", "delete", "head", "options"]

    def get_queryset(self):
        queryset = FileAsset.objects.filter(owner=self.request.user).select_related("folder", "box", "project")
        folder_id = self.request.query_params.get("folder")
        if folder_id:
            queryset = queryset.filter(folder_id=folder_id)
        return queryset

    @action(detail=True, methods=["get"])
    def download(self, request, pk=None):
        asset = self.get_object()
        filename = get_valid_filename(asset.original_name) or "download"
        response = HttpResponse(bytes(asset.data), content_type="application/octet-stream")
        response["Content-Disposition"] = f'attachment; filename="{filename}"'
        response["Content-Length"] = str(asset.size)
        response["X-Content-Type-Options"] = "nosniff"
        return response

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)
