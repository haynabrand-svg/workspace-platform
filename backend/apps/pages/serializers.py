from rest_framework import serializers

from apps.boxes.models import Box
from apps.workspaces.models import WorkspaceMembership
from .models import Page


class PageSerializer(serializers.ModelSerializer):
    box = serializers.PrimaryKeyRelatedField(queryset=Box.objects.all(), allow_null=True, required=False)

    class Meta:
        model = Page
        fields = ["id", "owner", "box", "title", "content", "created_at", "updated_at"]
        read_only_fields = ["id", "owner", "created_at", "updated_at"]

    def validate_box(self, box):
        request = self.context.get("request")
        if box and request:
            if box.workspace_id:
                if not WorkspaceMembership.objects.filter(workspace_id=box.workspace_id, user=request.user).exists():
                    raise serializers.ValidationError("You do not have access to this shared Box.")
            elif box.owner_id != request.user.id:
                raise serializers.ValidationError("You do not have access to this Box.")
        return box
