from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from apps.projects.models import Project, Task
from apps.workspaces.models import Workspace, WorkspaceMembership
from .models import Idea, IdeaComment

User = get_user_model()


class WorkspaceIdeaApiTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(username="idea-owner", password="Test-password-2026!")
        self.member = User.objects.create_user(username="idea-member", password="Test-password-2026!")
        self.outsider = User.objects.create_user(username="idea-outsider", password="Test-password-2026!")
        self.workspace = Workspace.objects.create(name="Green Club", created_by=self.owner)
        WorkspaceMembership.objects.create(workspace=self.workspace, user=self.owner, role=WorkspaceMembership.OWNER)
        WorkspaceMembership.objects.create(workspace=self.workspace, user=self.member)
        self.project = Project.objects.create(owner=self.owner, workspace=self.workspace, name="Campus garden")
        self.url = f"/api/v1/workspaces/{self.workspace.id}/ideas/"
        self.client.force_authenticate(self.member)

    def create_idea(self):
        response = self.client.post(self.url, {"title": "Start a campus garden", "description": "Use an unused area."}, format="json")
        self.assertEqual(response.status_code, 201)
        return response.data["id"]

    def test_member_can_submit_idea_and_comment(self):
        idea_id = self.create_idea()
        response = self.client.post(f"{self.url}{idea_id}/comments/", {"body": "I can help research plants."}, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(IdeaComment.objects.get(id=response.data["id"]).author, self.member)

    def test_non_member_cannot_list_or_create_ideas(self):
        self.client.force_authenticate(self.outsider)
        self.assertEqual(self.client.get(self.url).status_code, 403)
        self.assertEqual(self.client.post(self.url, {"title": "Private idea"}).status_code, 403)

    def test_owner_can_accept_and_convert_idea_to_task(self):
        idea_id = self.create_idea()
        self.client.force_authenticate(self.owner)
        decided = self.client.post(f"{self.url}{idea_id}/decide/", {"status": Idea.ACCEPTED, "decision_note": "Good fit for this term."}, format="json")
        self.assertEqual(decided.status_code, 200)
        converted = self.client.post(f"{self.url}{idea_id}/convert/", {"project": self.project.id, "assignee": self.member.id}, format="json")
        self.assertEqual(converted.status_code, 201)
        task = Task.objects.get(id=converted.data["task_id"])
        self.assertEqual(task.title, "Start a campus garden")
        self.assertEqual(task.assignee, self.member)
        self.assertEqual(Idea.objects.get(id=idea_id).status, Idea.CONVERTED)
        self.assertEqual(self.client.post(f"{self.url}{idea_id}/convert/", {"project": self.project.id}).status_code, 400)

    def test_member_cannot_make_decision(self):
        idea_id = self.create_idea()
        response = self.client.post(f"{self.url}{idea_id}/decide/", {"status": Idea.ACCEPTED}, format="json")
        self.assertEqual(response.status_code, 403)


    def test_member_can_convert_accepted_idea_only_when_admin_allows_task_management(self):
        idea_id = self.create_idea()
        self.client.force_authenticate(self.owner)
        self.client.post(f"{self.url}{idea_id}/decide/", {"status": Idea.ACCEPTED}, format="json")
        self.client.force_authenticate(self.member)
        denied = self.client.post(f"{self.url}{idea_id}/convert/", {"project": self.project.id}, format="json")
        self.assertEqual(denied.status_code, 403)
        self.assertFalse(Task.objects.filter(title="Start a campus garden").exists())

        self.workspace.members_can_manage_tasks = True
        self.workspace.save(update_fields=["members_can_manage_tasks"])
        allowed = self.client.post(f"{self.url}{idea_id}/convert/", {"project": self.project.id}, format="json")
        self.assertEqual(allowed.status_code, 201)
        self.assertTrue(Task.objects.filter(pk=allowed.data["task_id"]).exists())

    def test_only_accepted_ideas_can_be_converted(self):
        idea_id = self.create_idea()
        response = self.client.post(f"{self.url}{idea_id}/convert/", {"project": self.project.id}, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertFalse(Task.objects.filter(title="Start a campus garden").exists())

    def test_conversion_rejects_project_from_another_workspace(self):
        idea_id = self.create_idea()
        self.client.force_authenticate(self.owner)
        self.client.post(f"{self.url}{idea_id}/decide/", {"status": Idea.ACCEPTED}, format="json")
        other_workspace = Workspace.objects.create(name="Other", created_by=self.outsider)
        WorkspaceMembership.objects.create(workspace=other_workspace, user=self.outsider, role=WorkspaceMembership.OWNER)
        other_project = Project.objects.create(owner=self.outsider, workspace=other_workspace, name="Other project")
        response = self.client.post(f"{self.url}{idea_id}/convert/", {"project": other_project.id}, format="json")
        self.assertEqual(response.status_code, 404)

    def test_author_can_edit_own_idea_but_not_another_members_idea(self):
        idea_id = self.create_idea()
        response = self.client.patch(f"{self.url}{idea_id}/", {"title": "Updated idea"}, format="json")
        self.assertEqual(response.status_code, 200)
        self.client.force_authenticate(self.owner)
        self.assertEqual(self.client.patch(f"{self.url}{idea_id}/", {"title": "Owner edit"}).status_code, 403)
