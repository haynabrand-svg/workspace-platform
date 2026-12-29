from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from .models import DesignDocument, Workspace, WorkspaceMembership


class DesignDocumentApiTests(APITestCase):
    def setUp(self):
        self.owner = get_user_model().objects.create_user(username="designer", password="Test-password-2026!")
        self.member = get_user_model().objects.create_user(username="design-member", password="Test-password-2026!")
        self.outsider = get_user_model().objects.create_user(username="design-outsider", password="Test-password-2026!")
        self.workspace = Workspace.objects.create(name="Design team", created_by=self.owner)
        WorkspaceMembership.objects.create(workspace=self.workspace, user=self.owner, role=WorkspaceMembership.OWNER)
        self.client.force_authenticate(self.owner)

    def create_design(self, **kwargs):
        return self.client.post("/api/v1/designs/", kwargs, format="json")

    def test_create_design_and_persist_pages(self):
        response = self.create_design(title="Club flyer", format="square")
        self.assertEqual(response.status_code, 201)
        self.assertEqual((response.data["width"], response.data["height"]), (1080, 1080))
        self.assertEqual(len(response.data["pages"]), 1)
        self.assertTrue(DesignDocument.objects.filter(owner=self.owner, title="Club flyer").exists())

    def test_create_design_with_template_pages_in_one_request(self):
        page = {"id": "starter", "background": "#f3e6c8", "elements": [{"id": "headline", "type": "text", "x": 30, "y": 40, "width": 500, "height": 120, "text": "EVENT FLYER"}]}
        response = self.create_design(title="Event flyer", format="square", pages=[page])
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["pages"], [page])

    def test_change_saved_design_format_and_dimensions(self):
        created = self.create_design(title="Resize me", format="a4-portrait")
        changed = self.client.patch(f"/api/v1/designs/{created.data['id']}/", {"format": "presentation", "expected_version": 1}, format="json")
        self.assertEqual(changed.status_code, 200)
        self.assertEqual(changed.data["format"], "presentation")
        self.assertEqual((changed.data["width"], changed.data["height"]), (1280, 720))

    def test_member_can_edit_workspace_design_with_revision_check(self):
        created = self.create_design(title="Shared poster", workspace=self.workspace.id)
        self.assertEqual(created.status_code, 201)
        WorkspaceMembership.objects.create(workspace=self.workspace, user=self.member)
        self.client.force_authenticate(self.member)
        page = {"id": "page-1", "background": "#fff", "elements": [{"id": "headline", "type": "text", "x": 20, "y": 20, "width": 300, "height": 80, "text": "Hello"}]}
        saved = self.client.patch(f"/api/v1/designs/{created.data['id']}/", {"pages": [page], "expected_version": 1}, format="json")
        self.assertEqual(saved.status_code, 200)
        stale = self.client.patch(f"/api/v1/designs/{created.data['id']}/", {"pages": [page], "expected_version": 1}, format="json")
        self.assertEqual(stale.status_code, 409)

    def test_outsider_cannot_read_private_design(self):
        created = self.create_design(title="Private")
        self.client.force_authenticate(self.outsider)
        response = self.client.get(f"/api/v1/designs/{created.data['id']}/")
        self.assertEqual(response.status_code, 404)

    def test_non_owner_cannot_delete_shared_design(self):
        created = self.create_design(title="Shared", workspace=self.workspace.id)
        WorkspaceMembership.objects.create(workspace=self.workspace, user=self.member)
        self.client.force_authenticate(self.member)
        response = self.client.delete(f"/api/v1/designs/{created.data['id']}/")
        self.assertEqual(response.status_code, 403)

    def test_accepts_image_from_private_files_library(self):
        created = self.create_design()
        page = {"id": "page-1", "background": "#fff", "elements": [{"id": "image", "type": "image", "x": 0, "y": 0, "width": 100, "height": 100, "src": "/api/files/42/preview"}]}
        response = self.client.patch(f"/api/v1/designs/{created.data['id']}/", {"pages": [page]}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["pages"], [page])

    def test_rejects_unsafe_image_urls_and_invalid_elements(self):
        created = self.create_design()
        page = {"id": "page-1", "background": "#fff", "elements": [{"id": "image", "type": "image", "x": 0, "y": 0, "width": 100, "height": 100, "src": "javascript:alert(1)"}]}
        response = self.client.patch(f"/api/v1/designs/{created.data['id']}/", {"pages": [page]}, format="json")
        self.assertEqual(response.status_code, 400)

    def test_rejects_unsupported_format(self):
        response = self.create_design(format="unknown-format")
        self.assertEqual(response.status_code, 400)
