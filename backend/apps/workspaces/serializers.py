from rest_framework import serializers

from .models import Workspace, WorkspaceMembership


class WorkspaceSerializer(serializers.ModelSerializer):
    role = serializers.SerializerMethodField()
    member_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Workspace
        fields = ["id", "name", "description", "members_can_manage_tasks", "created_by", "role", "member_count", "created_at", "updated_at"]
        read_only_fields = ["id", "created_by", "role", "member_count", "created_at", "updated_at"]

    def get_role(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return None
        membership = WorkspaceMembership.objects.filter(workspace=obj, user=request.user).values_list("role", flat=True).first()
        return membership
