from django.db.models import Sum
from rest_framework import serializers
from apps.boxes.models import Box
from apps.projects.models import Project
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
        return parent


class FileAssetSerializer(serializers.ModelSerializer):
    upload = serializers.FileField(write_only=True, required=False)
    download_url = serializers.SerializerMethodField()

    class Meta:
        model = FileAsset
        fields = ["id", "folder", "box", "project", "original_name", "content_type", "size", "upload", "download_url", "created_at"]
        read_only_fields = ["id", "original_name", "content_type", "size", "download_url", "created_at"]

    def get_download_url(self, obj):
        request = self.context.get("request")
        path = f"/api/files/{obj.id}/download"
        return request.build_absolute_uri(path) if request else path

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
        for field, label in [("folder", "folder"), ("box", "Box"), ("project", "Project")]:
            obj = attrs.get(field)
            if obj and obj.owner_id != request.user.id:
                raise serializers.ValidationError({field: f"You do not have access to this {label}."})
        return attrs

    def create(self, validated_data):
        upload = validated_data.pop("upload")
        validated_data["owner"] = self.context["request"].user
        validated_data["original_name"] = upload.name[:255]
        validated_data["content_type"] = upload.content_type or "application/octet-stream"
        validated_data["size"] = upload.size
        validated_data["data"] = upload.read()
        return FileAsset.objects.create(**validated_data)
