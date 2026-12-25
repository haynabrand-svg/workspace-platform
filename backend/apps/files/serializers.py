from django.db.models import Sum
from rest_framework import serializers
from rest_framework.reverse import reverse

from apps.boxes.models import Box
from apps.projects.models import Project
from apps.workspaces.models import WorkspaceMembership
from .models import FileAsset, FileFolder


class FileFolderSerializer(serializers.ModelSerializer):
    class Meta:
        model = FileFolder
        fields = ["id", "name", "parent", "created_at"]
        read_only_fields = ["id", "created_at"]

    def validate_parent(self, parent):
        request = self.context.get("request")
        if parent and request and parent.owner_id != request.user.id:
            raise serializers.ValidationError("You do not have access to this folder.")

        # A folder cannot be nested inside itself or one of its descendants.
        # Otherwise the breadcrumb traversal can loop forever.
        if parent and self.instance:
            visited = set()
            ancestor = parent
            while ancestor:
                if ancestor.pk == self.instance.pk:
                    raise serializers.ValidationError("A folder cannot be moved inside itself or one of its subfolders.")
                if ancestor.pk in visited:
                    raise serializers.ValidationError("This folder hierarchy is invalid.")
                visited.add(ancestor.pk)
                ancestor = ancestor.parent
        return parent


class FileAssetSerializer(serializers.ModelSerializer):
    upload = serializers.FileField(write_only=True, required=False)
    download_url = serializers.SerializerMethodField()
    can_manage = serializers.SerializerMethodField()

    class Meta:
        model = FileAsset
        fields = ["id", "folder", "box", "project", "original_name", "content_type", "size", "upload", "download_url", "can_manage", "created_at"]
        read_only_fields = ["id", "original_name", "content_type", "size", "download_url", "created_at"]

    def get_download_url(self, obj):
        request = self.context.get("request")
        if not request:
            return reverse("file-download", kwargs={"pk": obj.pk})
        return reverse("file-download", kwargs={"pk": obj.pk}, request=request)

    def get_can_manage(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False
        workspace_id = (
            obj.box.workspace_id if obj.box_id and obj.box.workspace_id else
            obj.project.workspace_id if obj.project_id and obj.project.workspace_id else None
        )
        if workspace_id is None:
            return obj.owner_id == request.user.id
        role = WorkspaceMembership.objects.filter(
            workspace_id=workspace_id, user=request.user
        ).values_list("role", flat=True).first()
        return role in {WorkspaceMembership.OWNER, WorkspaceMembership.ADMIN}

    def _can_access_resource(self, obj, user):
        workspace_id = getattr(obj, "workspace_id", None)
        if workspace_id:
            return WorkspaceMembership.objects.filter(workspace_id=workspace_id, user=user).exists()
        return obj.owner_id == user.id

    def validate(self, attrs):
        request = self.context.get("request")
        upload = attrs.get("upload")
        if self.instance is None and not upload:
            raise serializers.ValidationError({"upload": "Choose a file to upload."})
        if upload:
            if upload.size > FileAsset.MAX_FILE_SIZE:
                raise serializers.ValidationError({"upload": "Each file must be 5 MB or smaller."})
            used = FileAsset.objects.filter(owner=request.user).aggregate(total=Sum("size"))["total"] or 0
            if used + upload.size > FileAsset.OWNER_QUOTA:
                raise serializers.ValidationError({"upload": "Your Files storage limit is 25 MB per account."})

        folder = attrs.get("folder")
        if folder and folder.owner_id != request.user.id:
            raise serializers.ValidationError({"folder": "You do not have access to this folder."})

        box = attrs.get("box", self.instance.box if self.instance else None)
        project = attrs.get("project", self.instance.project if self.instance else None)
        if box and not self._can_access_resource(box, request.user):
            raise serializers.ValidationError({"box": "You do not have access to this Box."})
        if project and not self._can_access_resource(project, request.user):
            raise serializers.ValidationError({"project": "You do not have access to this Project."})
        if box and project and box.workspace_id != project.workspace_id:
            raise serializers.ValidationError({"project": "The Box and Project must belong to the same Workspace."})

        if self.instance:
            current_workspace_id = (
                self.instance.box.workspace_id if self.instance.box_id and self.instance.box.workspace_id else
                self.instance.project.workspace_id if self.instance.project_id and self.instance.project.workspace_id else None
            )
            target_workspace_id = (
                box.workspace_id if box and box.workspace_id else
                project.workspace_id if project and project.workspace_id else None
            )
            if current_workspace_id is not None and target_workspace_id != current_workspace_id:
                raise serializers.ValidationError({
                    "box": "A file already shared in a Workspace cannot be moved to a different Workspace or back to a personal space. Upload a copy to the destination instead."
                })

        # Workspace-shared files must not be hidden inside a member's private
        # folder. Shared resources stay at the shared library root.
        shared_resource = (box and box.workspace_id) or (project and project.workspace_id)
        folder = attrs.get("folder", self.instance.folder if self.instance else None)
        if shared_resource and folder:
            raise serializers.ValidationError({
                "folder": "A file linked to a shared Workspace resource cannot be stored in a personal folder."
            })
        return attrs

    def create(self, validated_data):
        upload = validated_data.pop("upload")
        validated_data["owner"] = self.context["request"].user
        validated_data["original_name"] = upload.name[:255]
        validated_data["content_type"] = upload.content_type or "application/octet-stream"
        validated_data["size"] = upload.size
        validated_data["data"] = upload.read()
        return FileAsset.objects.create(**validated_data)
