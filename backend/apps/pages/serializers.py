from rest_framework import serializers

from apps.boxes.models import Box
from apps.workspaces.models import WorkspaceMembership
from .models import Page


class PageSerializer(serializers.ModelSerializer):
    box = serializers.PrimaryKeyRelatedField(queryset=Box.objects.all(), allow_null=True, required=False)
    content = serializers.CharField(required=False, allow_blank=True, max_length=100000)
    can_delete = serializers.SerializerMethodField()
    can_manage_location = serializers.SerializerMethodField()

    class Meta:
        model = Page
        fields = ["id", "owner", "box", "title", "content", "can_delete", "can_manage_location", "created_at", "updated_at"]
        read_only_fields = ["id", "owner", "created_at", "updated_at"]

    def get_can_manage_location(self, obj):
        request = self.context.get("request")
        return bool(request and request.user.is_authenticated and obj.owner_id == request.user.id)

    def get_can_delete(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False
        if obj.owner_id == request.user.id:
            return True
        if obj.box_id and obj.box.workspace_id:
            return WorkspaceMembership.objects.filter(
                workspace_id=obj.box.workspace_id,
                user=request.user,
                role__in=[WorkspaceMembership.OWNER, WorkspaceMembership.ADMIN],
            ).exists()
        return False

    def validate(self, attrs):
        request = self.context.get("request")
        if self.instance and request and self.instance.owner_id != request.user.id:
            # Collaborators may edit page content, but only the author controls its Box.
            attrs.pop("box", None)
        return attrs

    def validate_box(self, box):
        request = self.context.get("request")
        if box and request:
            if box.workspace_id:
                if not WorkspaceMembership.objects.filter(workspace_id=box.workspace_id, user=request.user).exists():
                    raise serializers.ValidationError("You do not have access to this shared Box.")
            elif box.owner_id != request.user.id:
                raise serializers.ValidationError("You do not have access to this Box.")
        return box
