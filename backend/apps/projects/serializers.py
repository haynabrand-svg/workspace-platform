from rest_framework import serializers
from apps.boxes.models import Box
from .models import Project, Task


class TaskSerializer(serializers.ModelSerializer):
    project = serializers.PrimaryKeyRelatedField(queryset=Project.objects.none(), required=True)

    class Meta:
        model = Task
        fields = ["id", "project", "parent", "title", "description", "status", "priority", "due_date", "position", "created_at", "updated_at"]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_fields(self):
        fields = super().get_fields()
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            fields["project"].queryset = Project.objects.filter(owner=request.user)
        return fields

    def validate(self, attrs):
        project = attrs.get("project") or (self.instance.project if self.instance else None)
        parent = attrs.get("parent")
        if parent and (project is None or parent.project_id != project.id):
            raise serializers.ValidationError({"parent": "A subtask must belong to the same project."})
        return attrs


class ProjectSerializer(serializers.ModelSerializer):
    box = serializers.PrimaryKeyRelatedField(queryset=Box.objects.all(), allow_null=True, required=False)
    tasks = TaskSerializer(many=True, read_only=True)
    task_count = serializers.IntegerField(read_only=True)
    completed_task_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Project
        fields = ["id", "owner", "box", "name", "description", "status", "priority", "due_date", "tasks", "task_count", "completed_task_count", "created_at", "updated_at"]
        read_only_fields = ["id", "owner", "tasks", "task_count", "completed_task_count", "created_at", "updated_at"]

    def validate_box(self, box):
        request = self.context.get("request")
        if box and request and box.owner_id != request.user.id:
            raise serializers.ValidationError("You do not have access to this Box.")
        return box
