from rest_framework import serializers

from apps.workspaces.models import Workspace, WorkspaceMembership
from .models import Box


class BoxSerializer(serializers.ModelSerializer):
    can_manage = serializers.SerializerMethodField()
    color = serializers.ChoiceField(choices=["sage", "blue", "lavender", "peach", "sand"], default="sage")
    workspace = serializers.PrimaryKeyRelatedField(queryset=Workspace.objects.none(), allow_null=True, required=False)

    class Meta:
        model = Box
        fields = ["id", "owner", "workspace", "name", "description", "color", "can_manage", "created_at", "updated_at"]
        read_only_fields = ["id", "owner", "created_at", "updated_at"]

    def get_can_manage(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False
        if obj.workspace_id is None:
            return obj.owner_id == request.user.id
        role = WorkspaceMembership.objects.filter(
            workspace_id=obj.workspace_id, user=request.user
        ).values_list("role", flat=True).first()
        return role in {WorkspaceMembership.OWNER, WorkspaceMembership.ADMIN}

    def get_fields(self):
        fields = super().get_fields()
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            fields["workspace"].queryset = Workspace.objects.filter(memberships__user=request.user)
        return fields

    def validate_workspace(self, workspace):
        request = self.context.get("request")
        if workspace and request and not WorkspaceMembership.objects.filter(workspace=workspace, user=request.user).exists():
            raise serializers.ValidationError("You must be a member of this Workspace.")
        if self.instance and workspace_id(workspace) != self.instance.workspace_id:
            raise serializers.ValidationError("A Box cannot be moved between personal and shared spaces or between Workspaces.")
        return workspace


def workspace_id(workspace):
    return workspace.id if workspace else None
