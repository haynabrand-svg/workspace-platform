from django.contrib.auth import get_user_model
from django.db.models import Q
from rest_framework import serializers

from apps.boxes.models import Box
from apps.workspaces.models import Workspace, WorkspaceMembership
from .models import Project, Task

User = get_user_model()


class TaskSerializer(serializers.ModelSerializer):
    project = serializers.PrimaryKeyRelatedField(queryset=Project.objects.none(), required=True)
    assignee = serializers.PrimaryKeyRelatedField(queryset=User.objects.all(), allow_null=True, required=False)
    assignee_username = serializers.SerializerMethodField()

    class Meta:
        model = Task
        fields = ["id", "project", "parent", "assignee", "assignee_username", "title", "description", "status", "priority", "due_date", "position", "created_at", "updated_at"]
        read_only_fields = ["id", "assignee_username", "created_at", "updated_at"]

    def get_fields(self):
        fields = super().get_fields()
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            fields["project"].queryset = Project.objects.filter(
                Q(owner=request.user, workspace__isnull=True) | Q(workspace__memberships__user=request.user)
            ).distinct()
        return fields

    def get_assignee_username(self, obj):
        return obj.assignee.get_username() if obj.assignee_id else None

    def validate(self, attrs):
        project = attrs.get("project") or (self.instance.project if self.instance else None)
        parent = attrs.get("parent")
        assignee = attrs.get("assignee", self.instance.assignee if self.instance else None)
        if parent and (project is None or parent.project_id != project.id):
            raise serializers.ValidationError({"parent": "A subtask must belong to the same project."})
        if assignee and project:
            if project.workspace_id:
                if not WorkspaceMembership.objects.filter(workspace_id=project.workspace_id, user=assignee).exists():
                    raise serializers.ValidationError({"assignee": "The assignee must be a member of this Workspace."})
            elif assignee.id != project.owner_id:
                raise serializers.ValidationError({"assignee": "Personal project tasks can only be assigned to the project owner."})
        return attrs


class ProjectSerializer(serializers.ModelSerializer):
    box = serializers.PrimaryKeyRelatedField(queryset=Box.objects.all(), allow_null=True, required=False)
    workspace = serializers.PrimaryKeyRelatedField(queryset=Workspace.objects.none(), allow_null=True, required=False)
    tasks = TaskSerializer(many=True, read_only=True)
    task_count = serializers.IntegerField(read_only=True)
    completed_task_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Project
        fields = ["id", "owner", "workspace", "box", "name", "description", "status", "priority", "due_date", "tasks", "task_count", "completed_task_count", "created_at", "updated_at"]
        read_only_fields = ["id", "owner", "tasks", "task_count", "completed_task_count", "created_at", "updated_at"]

    def get_fields(self):
        fields = super().get_fields()
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            fields["workspace"].queryset = Workspace.objects.filter(memberships__user=request.user)
        return fields

    def validate(self, attrs):
        request = self.context.get("request")
        box = attrs.get("box", self.instance.box if self.instance else None)
        workspace = attrs.get("workspace", self.instance.workspace if self.instance else None)

        if box and box.workspace_id:
            if workspace and workspace.id != box.workspace_id:
                raise serializers.ValidationError({"workspace": "The project and Box must belong to the same Workspace."})
            workspace = box.workspace
            attrs["workspace"] = workspace
        elif workspace and box:
            raise serializers.ValidationError({"box": "A shared project can only use a Box from the same Workspace."})

        if workspace and request and not WorkspaceMembership.objects.filter(workspace=workspace, user=request.user).exists():
            raise serializers.ValidationError({"workspace": "You must be a member of this Workspace."})
        return attrs

    def validate_box(self, box):
        request = self.context.get("request")
        if not box or not request:
            return box
        if box.workspace_id:
            if not WorkspaceMembership.objects.filter(workspace_id=box.workspace_id, user=request.user).exists():
                raise serializers.ValidationError("You do not have access to this shared Box.")
        elif box.owner_id != request.user.id:
            raise serializers.ValidationError("You do not have access to this Box.")
        return box
