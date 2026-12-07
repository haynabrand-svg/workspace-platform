from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import ModelViewSet
from .models import Project, Task
from .serializers import ProjectSerializer, TaskSerializer


class ProjectViewSet(ModelViewSet):
    serializer_class = ProjectSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Project.objects.filter(owner=self.request.user).select_related("box").annotate(
            task_count=__import__("django.db.models", fromlist=["Count"]).Count("tasks"),
            completed_task_count=__import__("django.db.models", fromlist=["Count"]).Count("tasks", filter=__import__("django.db.models", fromlist=["Q"]).Q(tasks__status="done")),
        ).prefetch_related("tasks")

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class TaskViewSet(ModelViewSet):
    serializer_class = TaskSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Task.objects.filter(project__owner=self.request.user).select_related("project", "parent")

    def get_serializer_context(self):
        context = super().get_serializer_context()
        project_id = self.request.data.get("project") or self.request.query_params.get("project")
        if project_id:
            context["project"] = Project.objects.filter(owner=self.request.user, id=project_id).first()
        return context

    def perform_create(self, serializer):
        project = Project.objects.get(owner=self.request.user, id=self.request.data.get("project"))
        serializer.save(project=project)
