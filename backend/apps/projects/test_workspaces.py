from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from apps.boxes.models import Box
from apps.projects.models import Project, Task
from apps.workspaces.models import Workspace, WorkspaceMembership

User = get_user_model()


class SharedProjectPermissionTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(username="project-owner", password="Test-password-2026!")
        self.member = User.objects.create_user(username="project-member", password="Test-password-2026!")
        self.outsider = User.objects.create_user(username="project-outsider", password="Test-password-2026!")
        self.workspace = Workspace.objects.create(name="Community Build", created_by=self.owner)
        WorkspaceMembership.objects.create(workspace=self.workspace, user=self.owner, role="owner")
        WorkspaceMembership.objects.create(workspace=self.workspace, user=self.member, role="member")
        self.box = Box.objects.create(owner=self.owner, workspace=self.workspace, name="Shared Box")
        self.project = Project.objects.create(owner=self.owner, workspace=self.workspace, box=self.box, name="Shared project")
        self.task = Task.objects.create(project=self.project, title="Research")

    def test_member_can_access_shared_project_and_tasks(self):
        self.client.force_authenticate(self.member)
        project = self.client.get(f"/api/v1/projects/{self.project.id}/")
        task = self.client.get(f"/api/v1/projects/tasks/{self.task.id}/")
        self.assertEqual(project.status_code, 200)
        self.assertEqual(task.status_code, 200)

    def test_non_member_cannot_access_shared_project_or_task(self):
        self.client.force_authenticate(self.outsider)
        project = self.client.get(f"/api/v1/projects/{self.project.id}/")
        task = self.client.get(f"/api/v1/projects/tasks/{self.task.id}/")
        self.assertEqual(project.status_code, 404)
        self.assertEqual(task.status_code, 404)

    def test_regular_member_cannot_edit_shared_project(self):
        self.client.force_authenticate(self.member)
        response = self.client.patch(f"/api/v1/projects/{self.project.id}/", {"name": "Hijacked"}, format="json")
        self.assertEqual(response.status_code, 403)

    def test_member_can_create_task_in_shared_project_when_owner_allows_it(self):
        self.workspace.members_can_manage_tasks = True
        self.workspace.save(update_fields=["members_can_manage_tasks"])
        self.client.force_authenticate(self.member)
        response = self.client.post("/api/v1/projects/tasks/", {"project": self.project.id, "title": "Prepare presentation"}, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(Task.objects.get(pk=response.data["id"]).project, self.project)

    def test_member_can_create_shared_project_in_shared_box(self):
        self.client.force_authenticate(self.member)
        response = self.client.post("/api/v1/projects/", {"name": "Member project", "box": self.box.id}, format="json")
        self.assertEqual(response.status_code, 201)
        created = Project.objects.get(pk=response.data["id"])
        self.assertEqual(created.workspace, self.workspace)

    def test_member_cannot_create_project_for_unrelated_workspace(self):
        self.client.force_authenticate(self.outsider)
        response = self.client.post("/api/v1/projects/", {"name": "Forbidden", "workspace": self.workspace.id}, format="json")
        self.assertEqual(response.status_code, 400)

    def test_task_can_be_assigned_to_workspace_member(self):
        self.client.force_authenticate(self.owner)
        response = self.client.post(
            "/api/v1/projects/tasks/",
            {"project": self.project.id, "title": "Prepare slides", "assignee": self.member.id},
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        task = Task.objects.get(pk=response.data["id"])
        self.assertEqual(task.assignee, self.member)
        self.assertEqual(response.data["assignee_username"], self.member.username)

    def test_task_cannot_be_assigned_to_non_member(self):
        self.client.force_authenticate(self.owner)
        response = self.client.post(
            "/api/v1/projects/tasks/",
            {"project": self.project.id, "title": "Private assignment", "assignee": self.outsider.id},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertFalse(Task.objects.filter(title="Private assignment").exists())

    def test_project_and_box_must_share_workspace(self):
        personal_box = Box.objects.create(owner=self.owner, name="Personal box")
        self.client.force_authenticate(self.member)
        response = self.client.post("/api/v1/projects/", {"name": "Mismatch", "workspace": self.workspace.id, "box": personal_box.id}, format="json")
        self.assertEqual(response.status_code, 400)
