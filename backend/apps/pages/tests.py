from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APIClient, APITestCase
from apps.boxes.models import Box
from .models import Page

User = get_user_model()

class PageApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="page-owner", password="Test-password-2026!")
        self.other = User.objects.create_user(username="page-other", password="Test-password-2026!")
        self.box = Box.objects.create(owner=self.user, name="Writing")
        self.other_box = Box.objects.create(owner=self.other, name="Private")
        self.client.force_authenticate(user=self.user)

    def test_create_standalone_page(self):
        response = self.client.post("/api/v1/pages/", {"title": "Essay", "content": "<p>Draft</p>"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIsNone(response.data["box"])
        self.assertEqual(Page.objects.get().owner, self.user)

    def test_create_page_in_owned_box(self):
        response = self.client.post("/api/v1/pages/", {"box": self.box.id, "title": "Plan"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["box"], self.box.id)

    def test_cannot_attach_page_to_another_users_box(self):
        response = self.client.post("/api/v1/pages/", {"box": self.other_box.id, "title": "No"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_users_only_see_their_own_pages(self):
        Page.objects.create(owner=self.user, title="Mine")
        Page.objects.create(owner=self.other, title="Theirs")
        response = self.client.get("/api/v1/pages/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([row["title"] for row in response.data], ["Mine"])

    def test_users_cannot_access_another_users_page(self):
        page = Page.objects.create(owner=self.other, title="Private")
        response = self.client.get(f"/api/v1/pages/{page.id}/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_page_content_is_limited_to_100000_characters(self):
        response = self.client.post(
            "/api/v1/pages/",
            {"title": "Oversized page", "content": "x" * 100001},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(Page.objects.filter(title="Oversized page").exists())

    def test_collaborator_cannot_move_or_delete_another_authors_shared_page(self):
        from apps.workspaces.models import Workspace, WorkspaceMembership

        workspace = Workspace.objects.create(name="Shared page permissions", created_by=self.other)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.other, role=WorkspaceMembership.OWNER)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.user, role=WorkspaceMembership.MEMBER)
        shared_box = Box.objects.create(owner=self.other, workspace=workspace, name="Team pages")
        page = Page.objects.create(owner=self.other, box=shared_box, title="Team page", content="Original")

        detail = self.client.get(f"/api/v1/pages/{page.id}/")
        self.assertEqual(detail.status_code, status.HTTP_200_OK)
        self.assertFalse(detail.data["can_delete"])
        updated = self.client.patch(
            f"/api/v1/pages/{page.id}/",
            {"box": self.box.id, "content": "Collaborative edit"},
            format="json",
        )
        self.assertEqual(updated.status_code, status.HTTP_200_OK)
        page.refresh_from_db()
        self.assertEqual(page.box_id, shared_box.id)
        self.assertEqual(page.content, "Collaborative edit")

        denied = self.client.delete(f"/api/v1/pages/{page.id}/")
        self.assertEqual(denied.status_code, status.HTTP_403_FORBIDDEN)
        self.assertTrue(Page.objects.filter(pk=page.pk).exists())

        self.client.force_authenticate(self.other)
        self.assertTrue(self.client.get(f"/api/v1/pages/{page.id}/").data["can_delete"])
        self.assertEqual(self.client.delete(f"/api/v1/pages/{page.id}/").status_code, status.HTTP_204_NO_CONTENT)

    def test_unauthenticated_users_are_rejected(self):
        response = APIClient().get("/api/v1/pages/")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
