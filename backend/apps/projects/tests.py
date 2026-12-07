from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from apps.boxes.models import Box
from .models import Project, Task


class ProjectAPITests(APITestCase):
    def setUp(self):
        User = get_user_model()
        self.user = User.objects.create_user(username="owner", password="test-pass-123")
        self.other = User.objects.create_user(username="other", password="test-pass-123")
        self.client.force_authenticate(self.user)

    def test_create_project_and_task(self):
        response = self.client.post("/api/v1/projects/", {"name": "Sourcea", "status": "active"}, format="json")
        self.assertEqual(response.status_code, 201)
        project_id = response.data["id"]
        task = self.client.post("/api/v1/projects/tasks/", {"project": project_id, "title": "Research"}, format="json")
        self.assertEqual(task.status_code, 201)
        self.assertEqual(Task.objects.get(id=task.data["id"]).project.owner, self.user)

    def test_cannot_create_project_in_someone_elses_box(self):
        foreign_box = Box.objects.create(owner=self.other, name="Private")
        response = self.client.post("/api/v1/projects/", {"name": "Invalid", "box": foreign_box.id}, format="json")
        self.assertEqual(response.status_code, 400)

    def test_users_only_see_their_projects(self):
        Project.objects.create(owner=self.other, name="Private project")
        response = self.client.get("/api/v1/projects/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 0)

    def test_cannot_access_another_users_task(self):
        project = Project.objects.create(owner=self.other, name="Private")
        task = Task.objects.create(project=project, title="Secret")
        response = self.client.get(f"/api/v1/projects/tasks/{task.id}/")
        self.assertEqual(response.status_code, 404)

    def test_cannot_assign_task_to_another_users_project(self):
        foreign_project = Project.objects.create(owner=self.other, name="Private")
        response = self.client.post("/api/v1/projects/tasks/", {"project": foreign_project.id, "title": "Forbidden"}, format="json")
        self.assertEqual(response.status_code, 400)

    def test_subtask_must_belong_to_same_project(self):
        first = Project.objects.create(owner=self.user, name="First")
        second = Project.objects.create(owner=self.user, name="Second")
        parent = Task.objects.create(project=second, title="Parent")
        response = self.client.post("/api/v1/projects/tasks/", {"project": first.id, "parent": parent.id, "title": "Invalid child"}, format="json")
        self.assertEqual(response.status_code, 400)
