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
    can_manage = serializers.SerializerMethodField()

    class Meta:
        model = Task
        fields = ["id", "project", "parent", "assignee", "assignee_username", "can_manage", "title", "description", "status", "priority", "due_date", "position", "created_at", "updated_at"]
        read_only_fields = ["id", "assignee_username", "can_manage", "created_at", "updated_at"]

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

    def get_can_manage(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False
        project = obj.project
        if project.workspace_id is None:
            return project.owner_id == request.user.id
        membership = WorkspaceMembership.objects.filter(
            workspace_id=project.workspace_id, user=request.user
        ).select_related("workspace").first()
        return bool(
            membership and (
                membership.role in {WorkspaceMembership.OWNER, WorkspaceMembership.ADMIN}
                or membership.workspace.members_can_manage_tasks
            )
        )

    def validate(self, attrs):
        project = attrs.get("project") or (self.instance.project if self.instance else None)
        parent = attrs.get("parent", self.instance.parent if self.instance else None)
        assignee = attrs.get("assignee", self.instance.assignee if self.instance else None)
        if self.instance and "project" in attrs and project.id != self.instance.project_id:
            source_project = self.instance.project
            # A task may move between projects only inside the same ownership
            # boundary. Never move shared workspace data into a personal
            # project, or between separate workspaces.
            if source_project.workspace_id != project.workspace_id:
                raise serializers.ValidationError({"project": "A task cannot be moved across personal and shared spaces or between Workspaces."})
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
    can_manage = serializers.SerializerMethodField()
    can_manage_tasks = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = ["id", "owner", "workspace", "box", "name", "description", "status", "priority", "due_date", "tasks", "task_count", "completed_task_count", "team_roles", "can_manage", "can_manage_tasks", "created_at", "updated_at"]
        read_only_fields = ["id", "owner", "tasks", "task_count", "completed_task_count", "can_manage", "can_manage_tasks", "created_at", "updated_at"]

    def get_fields(self):
        fields = super().get_fields()
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            fields["workspace"].queryset = Workspace.objects.filter(memberships__user=request.user)
        return fields

    def get_can_manage(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False
        if obj.workspace_id is None:
            return obj.owner_id == request.user.id
        role = WorkspaceMembership.objects.filter(workspace_id=obj.workspace_id, user=request.user).values_list("role", flat=True).first()
        return role in {WorkspaceMembership.OWNER, WorkspaceMembership.ADMIN}

    def get_can_manage_tasks(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False
        if obj.workspace_id is None:
            return obj.owner_id == request.user.id
        membership = WorkspaceMembership.objects.filter(
            workspace_id=obj.workspace_id, user=request.user
        ).select_related("workspace").first()
        return bool(
            membership and (
                membership.role in {WorkspaceMembership.OWNER, WorkspaceMembership.ADMIN}
                or membership.workspace.members_can_manage_tasks
            )
        )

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

        if self.instance and (workspace.id if workspace else None) != self.instance.workspace_id:
            raise serializers.ValidationError({
                "workspace": "A project cannot be moved between personal and shared spaces or between Workspaces."
            })

        team_roles = attrs.get("team_roles", self.instance.team_roles if self.instance else {})
        if not isinstance(team_roles, dict):
            raise serializers.ValidationError({"team_roles": "Team roles must be an object keyed by member ID."})
        allowed_members = set(WorkspaceMembership.objects.filter(workspace=workspace).values_list("user_id", flat=True)) if workspace else {self.instance.owner_id if self.instance else request.user.id}
        cleaned_roles = {}
        for member_id, role_title in team_roles.items():
            try:
                member_id_int = int(member_id)
            except (TypeError, ValueError):
                raise serializers.ValidationError({"team_roles": "Each team role key must be a valid member ID."})
            if member_id_int not in allowed_members:
                raise serializers.ValidationError({"team_roles": "Roles can only be assigned to members of this project."})
            if not isinstance(role_title, str) or len(role_title.strip()) > 80:
                raise serializers.ValidationError({"team_roles": "Each role must be text of at most 80 characters."})
            if role_title.strip():
                cleaned_roles[str(member_id_int)] = role_title.strip()
        attrs["team_roles"] = cleaned_roles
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
