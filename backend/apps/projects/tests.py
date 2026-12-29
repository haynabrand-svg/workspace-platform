from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from apps.boxes.models import Box
from apps.workspaces.models import Workspace, WorkspaceMembership
from .models import Project, Task


class ProjectAPITests(APITestCase):
    def setUp(self):
        User = get_user_model()
        self.user = User.objects.create_user(username="owner", password="test-pass-123")
        self.other = User.objects.create_user(username="other", password="test-pass-123")
        self.client.force_authenticate(self.user)

    def test_personal_task_cannot_be_assigned_to_another_user(self):
        project = Project.objects.create(owner=self.user, name="Personal")
        response = self.client.post(
            "/api/v1/projects/tasks/",
            {"project": project.id, "title": "Private task", "assignee": self.other.id},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertFalse(Task.objects.filter(title="Private task").exists())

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
        self.assertEqual(len(response.data), 0)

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

    def test_owner_can_update_and_delete_project(self):
        project = Project.objects.create(owner=self.user, name="Draft")
        updated = self.client.patch(
            f"/api/v1/projects/{project.id}/",
            {"name": "Final", "status": "active"},
            format="json",
        )
        self.assertEqual(updated.status_code, 200)
        project.refresh_from_db()
        self.assertEqual(project.name, "Final")
        self.assertEqual(project.status, "active")

        deleted = self.client.delete(f"/api/v1/projects/{project.id}/")
        self.assertEqual(deleted.status_code, 204)
        self.assertFalse(Project.objects.filter(id=project.id).exists())


    def test_shared_project_creator_cannot_manage_without_admin_role(self):
        workspace = Workspace.objects.create(name="Shared projects", created_by=self.user)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.user, role=WorkspaceMembership.OWNER)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.other, role=WorkspaceMembership.MEMBER)
        project = Project.objects.create(owner=self.other, workspace=workspace, name="Shared research")

        self.client.force_authenticate(self.other)
        detail = self.client.get(f"/api/v1/projects/{project.id}/")
        self.assertEqual(detail.status_code, 200)
        self.assertFalse(detail.data["can_manage"])
        self.assertEqual(
            self.client.patch(f"/api/v1/projects/{project.id}/", {"name": "Changed"}, format="json").status_code,
            403,
        )
        self.assertEqual(self.client.delete(f"/api/v1/projects/{project.id}/").status_code, 403)
        project.refresh_from_db()
        self.assertEqual(project.name, "Shared research")

        self.client.force_authenticate(self.user)
        self.assertTrue(self.client.get(f"/api/v1/projects/{project.id}/").data["can_manage"])
        self.assertEqual(
            self.client.patch(f"/api/v1/projects/{project.id}/", {"name": "Admin update"}, format="json").status_code,
            200,
        )


    def test_workspace_admin_cannot_move_project_into_another_workspace(self):
        destination_owner = get_user_model().objects.create_user(username="project-destination-owner", password="test-pass-123")
        source = Workspace.objects.create(name="Project source", created_by=self.user)
        destination = Workspace.objects.create(name="Project destination", created_by=destination_owner)
        WorkspaceMembership.objects.create(workspace=source, user=self.user, role=WorkspaceMembership.ADMIN)
        WorkspaceMembership.objects.create(workspace=destination, user=destination_owner, role=WorkspaceMembership.OWNER)
        WorkspaceMembership.objects.create(workspace=destination, user=self.user, role=WorkspaceMembership.MEMBER)
        project = Project.objects.create(owner=self.user, workspace=source, name="Protected project")

        response = self.client.patch(
            f"/api/v1/projects/{project.id}/",
            {"workspace": destination.id},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        project.refresh_from_db()
        self.assertEqual(project.workspace_id, source.id)

    def test_owner_can_assign_a_project_specific_role(self):
        project = Project.objects.create(owner=self.user, name="Team project")
        response = self.client.patch(
            f"/api/v1/projects/{project.id}/",
            {"team_roles": {str(self.user.id): "Project lead"}},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        project.refresh_from_db()
        self.assertEqual(project.team_roles, {str(self.user.id): "Project lead"})
        self.assertTrue(response.data["can_manage"])

    def test_workspace_member_cannot_change_project_team_roles(self):
        workspace = Workspace.objects.create(name="Shared", created_by=self.user)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.user, role=WorkspaceMembership.OWNER)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.other, role=WorkspaceMembership.MEMBER)
        project = Project.objects.create(owner=self.user, workspace=workspace, name="Shared project")
        self.client.force_authenticate(self.other)
        detail = self.client.get(f"/api/v1/projects/{project.id}/")
        self.assertEqual(detail.status_code, 200)
        self.assertFalse(detail.data["can_manage"])
        response = self.client.patch(
            f"/api/v1/projects/{project.id}/",
            {"team_roles": {str(self.other.id): "Research lead"}},
            format="json",
        )
        self.assertEqual(response.status_code, 403)
        project.refresh_from_db()
        self.assertEqual(project.team_roles, {})

    def test_project_role_cannot_be_assigned_to_a_non_member(self):
        project = Project.objects.create(owner=self.user, name="Team project")
        response = self.client.patch(
            f"/api/v1/projects/{project.id}/",
            {"team_roles": {str(self.other.id): "Research lead"}},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        project.refresh_from_db()
        self.assertEqual(project.team_roles, {})

    def test_owner_can_update_and_delete_task(self):
        project = Project.objects.create(owner=self.user, name="Project")
        task = Task.objects.create(project=project, title="Research")
        updated = self.client.patch(
            f"/api/v1/projects/tasks/{task.id}/",
            {"status": "in_progress"},
            format="json",
        )
        self.assertEqual(updated.status_code, 200)
        task.refresh_from_db()
        self.assertEqual(task.status, "in_progress")

        deleted = self.client.delete(f"/api/v1/projects/tasks/{task.id}/")
        self.assertEqual(deleted.status_code, 204)
        self.assertFalse(Task.objects.filter(id=task.id).exists())

    def test_cannot_update_another_users_project(self):
        project = Project.objects.create(owner=self.other, name="Private")
        response = self.client.patch(
            f"/api/v1/projects/{project.id}/",
            {"name": "Changed"},
            format="json",
        )
        self.assertEqual(response.status_code, 404)
        project.refresh_from_db()
        self.assertEqual(project.name, "Private")

    def test_cannot_delete_another_users_project(self):
        project = Project.objects.create(owner=self.other, name="Private")
        response = self.client.delete(f"/api/v1/projects/{project.id}/")
        self.assertEqual(response.status_code, 404)
        self.assertTrue(Project.objects.filter(id=project.id).exists())

    def test_cannot_update_another_users_task(self):
        project = Project.objects.create(owner=self.other, name="Private")
        task = Task.objects.create(project=project, title="Secret")
        response = self.client.patch(
            f"/api/v1/projects/tasks/{task.id}/",
            {"status": "done"},
            format="json",
        )
        self.assertEqual(response.status_code, 404)
        task.refresh_from_db()
        self.assertEqual(task.status, "todo")

    def test_cannot_delete_another_users_task(self):
        project = Project.objects.create(owner=self.other, name="Private")
        task = Task.objects.create(project=project, title="Secret")
        response = self.client.delete(f"/api/v1/projects/tasks/{task.id}/")
        self.assertEqual(response.status_code, 404)
        self.assertTrue(Task.objects.filter(id=task.id).exists())


    def test_workspace_setting_controls_member_task_create_update_and_delete(self):
        workspace = Workspace.objects.create(name="Task permissions", created_by=self.user)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.user, role=WorkspaceMembership.OWNER)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.other, role=WorkspaceMembership.MEMBER)
        project = Project.objects.create(owner=self.user, workspace=workspace, name="Shared tasks")
        task = Task.objects.create(project=project, title="Existing task")

        self.client.force_authenticate(self.other)
        denied_create = self.client.post(
            "/api/v1/projects/tasks/",
            {"project": project.id, "title": "Not allowed"},
            format="json",
        )
        self.assertEqual(denied_create.status_code, 403)
        self.assertEqual(
            self.client.patch(f"/api/v1/projects/tasks/{task.id}/", {"status": "done"}, format="json").status_code,
            403,
        )
        self.assertEqual(self.client.delete(f"/api/v1/projects/tasks/{task.id}/").status_code, 403)

        self.client.force_authenticate(self.user)
        enabled = self.client.patch(
            f"/api/v1/workspaces/{workspace.id}/",
            {"members_can_manage_tasks": True},
            format="json",
        )
        self.assertEqual(enabled.status_code, 200)
        self.assertTrue(enabled.data["members_can_manage_tasks"])

        self.client.force_authenticate(self.other)
        allowed_create = self.client.post(
            "/api/v1/projects/tasks/",
            {"project": project.id, "title": "Member task"},
            format="json",
        )
        self.assertEqual(allowed_create.status_code, 201)
        self.assertEqual(
            self.client.patch(f"/api/v1/projects/tasks/{task.id}/", {"status": "done"}, format="json").status_code,
            200,
        )
        self.assertEqual(self.client.delete(f"/api/v1/projects/tasks/{allowed_create.data['id']}/").status_code, 204)

    def test_workspace_admin_can_configure_member_task_permissions(self):
        workspace = Workspace.objects.create(name="Admin settings", created_by=self.user)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.user, role=WorkspaceMembership.OWNER)
        admin = get_user_model().objects.create_user(username="task-admin", password="test-pass-123")
        WorkspaceMembership.objects.create(workspace=workspace, user=admin, role=WorkspaceMembership.ADMIN)
        self.client.force_authenticate(admin)
        response = self.client.patch(
            f"/api/v1/workspaces/{workspace.id}/",
            {"members_can_manage_tasks": True},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        workspace.refresh_from_db()
        self.assertTrue(workspace.members_can_manage_tasks)

    def test_workspace_member_cannot_move_shared_task_into_personal_project(self):
        workspace = Workspace.objects.create(name="Shared source", created_by=self.user)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.user, role=WorkspaceMembership.OWNER)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.other, role=WorkspaceMembership.MEMBER)
        workspace.members_can_manage_tasks = True
        workspace.save(update_fields=["members_can_manage_tasks"])
        shared_project = Project.objects.create(owner=self.user, workspace=workspace, name="Shared")
        personal_project = Project.objects.create(owner=self.other, name="Personal")
        task = Task.objects.create(project=shared_project, title="Confidential shared task")

        self.client.force_authenticate(self.other)
        response = self.client.patch(
            f"/api/v1/projects/tasks/{task.id}/",
            {"project": personal_project.id},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        task.refresh_from_db()
        self.assertEqual(task.project_id, shared_project.id)

    def test_workspace_member_cannot_move_task_to_another_workspace(self):
        first = Workspace.objects.create(name="First workspace", created_by=self.user)
        second = Workspace.objects.create(name="Second workspace", created_by=self.other)
        WorkspaceMembership.objects.create(workspace=first, user=self.user, role=WorkspaceMembership.OWNER)
        WorkspaceMembership.objects.create(workspace=first, user=self.other, role=WorkspaceMembership.MEMBER)
        first.members_can_manage_tasks = True
        first.save(update_fields=["members_can_manage_tasks"])
        WorkspaceMembership.objects.create(workspace=second, user=self.other, role=WorkspaceMembership.OWNER)
        source = Project.objects.create(owner=self.user, workspace=first, name="Source")
        destination = Project.objects.create(owner=self.other, workspace=second, name="Destination")
        task = Task.objects.create(project=source, title="Workspace task")

        self.client.force_authenticate(self.other)
        response = self.client.patch(
            f"/api/v1/projects/tasks/{task.id}/",
            {"project": destination.id},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        task.refresh_from_db()
        self.assertEqual(task.project_id, source.id)

