from django.db.models import Q
from django.http import FileResponse
from rest_framework.exceptions import PermissionDenied, ValidationError
from apps.workspaces.models import WorkspaceMembership
import mimetypes
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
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
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def _ensure_can_manage(self, asset):
        workspace_id = (
            asset.box.workspace_id if asset.box_id and asset.box.workspace_id else
            asset.project.workspace_id if asset.project_id and asset.project.workspace_id else None
        )
        if workspace_id is None:
            if asset.owner_id == self.request.user.id:
                return
        else:
            role = WorkspaceMembership.objects.filter(
                workspace_id=workspace_id, user=self.request.user
            ).values_list("role", flat=True).first()
            if role in {WorkspaceMembership.OWNER, WorkspaceMembership.ADMIN}:
                return
        raise PermissionDenied("Only the owner of a personal file or a workspace owner/admin can change or delete this file.")

    def perform_update(self, serializer):
        self._ensure_can_manage(self.get_object())
        serializer.save()

    def perform_destroy(self, instance):
        self._ensure_can_manage(instance)
        if instance.voice_notes.exists():
            raise ValidationError({
                "detail": "This file is still attached to one or more notes. Remove it from every note before deleting the file."
            })
        instance.delete()

    def get_queryset(self):
        # File bytes live in PostgreSQL. Exclude this large column from library
        # listings and fetch it lazily only when previewing or downloading.
        queryset = FileAsset.objects.filter(
            (Q(owner=self.request.user) & (Q(box__isnull=True) | Q(box__workspace__isnull=True)) & (Q(project__isnull=True) | Q(project__workspace__isnull=True)))
            | Q(box__workspace__memberships__user=self.request.user)
            | Q(project__workspace__memberships__user=self.request.user)
            | Q(voice_notes__box__workspace__memberships__user=self.request.user, voice_notes__audio_visibility="shared")
        ).select_related("folder", "box", "project").defer("data").distinct()
        folder_id = self.request.query_params.get("folder")
        project_id = self.request.query_params.get("project")
        box_id = self.request.query_params.get("box")
        if folder_id == "root":
            queryset = queryset.filter(folder__isnull=True)
        elif folder_id:
            queryset = queryset.filter(folder_id=folder_id)
        if project_id:
            queryset = queryset.filter(project_id=project_id)
        if box_id:
            queryset = queryset.filter(box_id=box_id)
        return queryset

    def _file_response(self, asset, attachment):
        inline_types = {
            "text/html", "text/plain", "text/css", "text/csv", "text/markdown", "text/xml", "application/xml", "application/json", "application/pdf",
            "image/png", "image/jpeg", "image/gif", "image/webp", "image/svg+xml",
            "audio/mpeg", "audio/mp4", "audio/wav", "audio/webm", "audio/ogg", "video/mp4", "video/webm",
        }
        detected_type = mimetypes.guess_type(asset.original_name)[0]
        supplied_type = asset.content_type.split(";")[0].strip() if asset.content_type else ""
        supplied_type = supplied_type if supplied_type and supplied_type != "application/octet-stream" else detected_type
        content_type = supplied_type if supplied_type in inline_types else "application/octet-stream"
        as_attachment = attachment or content_type == "application/octet-stream"
        response = FileResponse(
            __import__("io").BytesIO(bytes(asset.data)),
            as_attachment=as_attachment,
            filename=asset.original_name,
            content_type=content_type,
        )
        response["X-Content-Type-Options"] = "nosniff"
        response["Content-Security-Policy"] = "sandbox; default-src 'none'; img-src data: blob:; style-src 'unsafe-inline'; font-src data:; media-src data: blob:; object-src 'none'; base-uri 'none'; form-action 'none'"
        response["Cache-Control"] = "private, no-store"
        return response

    @action(detail=True, methods=["get"])
    def download(self, request, pk=None):
        return self._file_response(self.get_object(), attachment=True)

    @action(detail=True, methods=["get"])
    def preview(self, request, pk=None):
        return self._file_response(self.get_object(), attachment=False)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)
