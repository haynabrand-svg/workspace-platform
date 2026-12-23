from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APITestCase

from apps.boxes.models import Box
from apps.files.models import FileAsset
from apps.workspaces.models import Workspace, WorkspaceMembership

User = get_user_model()


class SharedFilePermissionTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(username="file-ws-owner", password="Test-password-2026!")
        self.member = User.objects.create_user(username="file-ws-member", password="Test-password-2026!")
        self.outsider = User.objects.create_user(username="file-ws-outsider", password="Test-password-2026!")
        self.workspace = Workspace.objects.create(name="Design Team", created_by=self.owner)
        WorkspaceMembership.objects.create(workspace=self.workspace, user=self.owner, role="owner")
        WorkspaceMembership.objects.create(workspace=self.workspace, user=self.member, role="member")
        self.box = Box.objects.create(owner=self.owner, workspace=self.workspace, name="Shared files")
        self.asset = FileAsset.objects.create(owner=self.owner, box=self.box, original_name="brief.txt", content_type="text/plain", size=5, data=b"hello")

    def test_member_can_list_and_download_shared_file(self):
        self.client.force_authenticate(self.member)
        listing = self.client.get("/api/v1/files/")
        self.assertEqual(listing.status_code, 200)
        self.assertEqual([row["id"] for row in listing.data], [self.asset.id])
        downloaded = self.client.get(f"/api/v1/files/{self.asset.id}/download/")
        self.assertEqual(downloaded.status_code, 200)

    def test_member_can_upload_to_shared_box(self):
        self.client.force_authenticate(self.member)
        upload = SimpleUploadedFile("member.txt", b"shared", content_type="text/plain")
        response = self.client.post("/api/v1/files/", {"upload": upload, "box": self.box.id}, format="multipart")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(FileAsset.objects.get(pk=response.data["id"]).owner, self.member)

    def test_regular_member_cannot_delete_another_members_shared_file(self):
        self.client.force_authenticate(self.member)
        response = self.client.delete(f"/api/v1/files/{self.asset.id}/")
        self.assertEqual(response.status_code, 403)
        self.assertTrue(FileAsset.objects.filter(pk=self.asset.id).exists())

    def test_non_member_cannot_access_shared_file(self):
        self.client.force_authenticate(self.outsider)
        self.assertEqual(self.client.get(f"/api/v1/files/{self.asset.id}/").status_code, 404)
