from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import connection
from django.test.utils import CaptureQueriesContext
from rest_framework.test import APITestCase
from apps.projects.models import Project
from .models import FileAsset, FileFolder


class FilesAPITests(APITestCase):
    def setUp(self):
        User = get_user_model()
        self.user = User.objects.create_user(username="files-owner", password="test-pass-123")
        self.other = User.objects.create_user(username="files-other", password="test-pass-123")
        self.client.force_authenticate(self.user)


    def test_cannot_delete_file_still_referenced_by_voice_note(self):
        from apps.notes.models import Note

        asset = FileAsset.objects.create(
            owner=self.user,
            original_name="voice-note.webm",
            content_type="audio/webm",
            size=1,
            data=b"x",
        )
        note = Note.objects.create(
            owner=self.user,
            title="Meeting note",
            content="Keep this recording",
            audio_file=asset,
        )

        response = self.client.delete(f"/api/v1/files/{asset.id}/")
        self.assertEqual(response.status_code, 400)
        self.assertTrue(FileAsset.objects.filter(pk=asset.id).exists())
        note.refresh_from_db()
        self.assertEqual(note.audio_file_id, asset.id)

    def test_upload_and_download_file(self):
        upload = SimpleUploadedFile("brief.txt", b"hello workspace", content_type="text/plain")
        created = self.client.post("/api/v1/files/", {"upload": upload}, format="multipart")
        self.assertEqual(created.status_code, 201)
        self.assertEqual(created.data["download_url"], f"http://testserver/api/v1/files/{created.data['id']}/download/")
        asset = FileAsset.objects.get(id=created.data["id"])
        self.assertEqual(asset.owner, self.user)
        downloaded = self.client.get(f"/api/v1/files/{asset.id}/download/")
        self.assertEqual(downloaded.status_code, 200)
        self.assertEqual(b"".join(downloaded.streaming_content) if hasattr(downloaded, "streaming_content") else downloaded.content, b"hello workspace")

    def test_create_folder_and_upload_into_it(self):
        folder = self.client.post("/api/v1/files/folders/", {"name": "Research"}, format="json")
        self.assertEqual(folder.status_code, 201)
        upload = SimpleUploadedFile("notes.txt", b"notes", content_type="text/plain")
        created = self.client.post("/api/v1/files/", {"upload": upload, "folder": folder.data["id"]}, format="multipart")
        self.assertEqual(created.status_code, 201)

    def test_cannot_use_another_users_folder(self):
        foreign = FileFolder.objects.create(owner=self.other, name="Private")
        upload = SimpleUploadedFile("notes.txt", b"notes", content_type="text/plain")
        response = self.client.post("/api/v1/files/", {"upload": upload, "folder": foreign.id}, format="multipart")
        self.assertEqual(response.status_code, 400)

    def test_users_only_see_their_files(self):
        FileAsset.objects.create(owner=self.other, original_name="secret.txt", size=1, data=b"x")
        response = self.client.get("/api/v1/files/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 0)

    def test_file_listing_does_not_select_binary_content(self):
        FileAsset.objects.create(
            owner=self.user, original_name="large.pdf", content_type="application/pdf",
            size=1024, data=b"x" * 1024,
        )
        with CaptureQueriesContext(connection) as captured:
            response = self.client.get("/api/v1/files/")
        self.assertEqual(response.status_code, 200)
        asset_queries = [
            query["sql"].lower() for query in captured
            if "fileasset" in query["sql"].lower() and query["sql"].lstrip().lower().startswith("select")
        ]
        self.assertTrue(asset_queries)
        self.assertTrue(all('"data"' not in query and ', data' not in query for query in asset_queries))

    def test_project_filter_returns_only_current_users_files(self):
        own_project = Project.objects.create(owner=self.user, name="Own project")
        foreign_project = Project.objects.create(owner=self.other, name="Foreign project")
        own_file = FileAsset.objects.create(
            owner=self.user, project=own_project, original_name="own.txt", size=1, data=b"x",
        )
        FileAsset.objects.create(
            owner=self.other, project=foreign_project, original_name="private.txt", size=1, data=b"x",
        )
        response = self.client.get(f"/api/v1/files/?project={own_project.id}")
        self.assertEqual(response.status_code, 200)
        self.assertEqual([item["id"] for item in response.data], [own_file.id])
        self.assertEqual(self.client.get(f"/api/v1/files/?project={foreign_project.id}").data, [])

    def test_shared_file_cannot_be_hidden_in_member_personal_folder(self):
        from apps.boxes.models import Box
        from apps.workspaces.models import Workspace, WorkspaceMembership

        workspace = Workspace.objects.create(name="Shared library", created_by=self.user)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.user, role=WorkspaceMembership.OWNER)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.other, role=WorkspaceMembership.MEMBER)
        box = Box.objects.create(owner=self.user, workspace=workspace, name="Team documents")
        folder = FileFolder.objects.create(owner=self.other, name="Private folder")
        self.client.force_authenticate(self.other)

        upload = SimpleUploadedFile("shared.txt", b"team content", content_type="text/plain")
        response = self.client.post(
            "/api/v1/files/",
            {"upload": upload, "box": box.id, "folder": folder.id},
            format="multipart",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("personal folder", str(response.data["folder"][0]))
        self.assertFalse(FileAsset.objects.filter(original_name="shared.txt").exists())

    def test_shared_file_can_be_uploaded_to_shared_library_root(self):
        from apps.boxes.models import Box
        from apps.workspaces.models import Workspace, WorkspaceMembership

        workspace = Workspace.objects.create(name="Shared library root", created_by=self.user)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.user, role=WorkspaceMembership.OWNER)
        box = Box.objects.create(owner=self.user, workspace=workspace, name="Team documents")
        upload = SimpleUploadedFile("shared.txt", b"team content", content_type="text/plain")
        response = self.client.post(
            "/api/v1/files/",
            {"upload": upload, "box": box.id},
            format="multipart",
        )
        self.assertEqual(response.status_code, 201)
        self.assertIsNone(FileAsset.objects.get(pk=response.data["id"]).folder_id)

    def test_file_owner_can_explicitly_share_a_personal_file_to_a_workspace(self):
        from apps.boxes.models import Box
        from apps.workspaces.models import Workspace, WorkspaceMembership

        workspace = Workspace.objects.create(name="Explicit file sharing", created_by=self.user)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.user, role=WorkspaceMembership.OWNER)
        box = Box.objects.create(owner=self.user, workspace=workspace, name="Shared library")
        asset = FileAsset.objects.create(
            owner=self.user, original_name="share-me.txt", size=1, data=b"x",
        )

        response = self.client.patch(
            f"/api/v1/files/{asset.id}/",
            {"box": box.id},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        asset.refresh_from_db()
        self.assertEqual(asset.box_id, box.id)

    def test_workspace_admin_cannot_move_file_into_another_workspace(self):
        from apps.boxes.models import Box
        from apps.workspaces.models import Workspace, WorkspaceMembership

        source = Workspace.objects.create(name="File source", created_by=self.user)
        destination_owner = get_user_model().objects.create_user(username="file-destination-owner", password="test-pass-123")
        destination = Workspace.objects.create(name="File destination", created_by=destination_owner)
        WorkspaceMembership.objects.create(workspace=source, user=self.user, role=WorkspaceMembership.OWNER)
        WorkspaceMembership.objects.create(workspace=destination, user=destination_owner, role=WorkspaceMembership.OWNER)
        WorkspaceMembership.objects.create(workspace=destination, user=self.user, role=WorkspaceMembership.MEMBER)
        source_box = Box.objects.create(owner=self.user, workspace=source, name="Source library")
        destination_box = Box.objects.create(owner=destination_owner, workspace=destination, name="Destination library")
        asset = FileAsset.objects.create(
            owner=self.user, box=source_box, original_name="sensitive.txt", size=1, data=b"x",
        )

        response = self.client.patch(
            f"/api/v1/files/{asset.id}/",
            {"box": destination_box.id},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        asset.refresh_from_db()
        self.assertEqual(asset.box_id, source_box.id)

    def test_file_can_be_linked_to_an_owned_project(self):
        project = Project.objects.create(owner=self.user, name="Research")
        asset = FileAsset.objects.create(owner=self.user, original_name="brief.txt", size=1, data=b"x")
        response = self.client.patch(f"/api/v1/files/{asset.id}/", {"project": project.id}, format="json")
        self.assertEqual(response.status_code, 200)
        asset.refresh_from_db()
        self.assertEqual(asset.project_id, project.id)

    def test_file_cannot_be_linked_to_another_users_project(self):
        project = Project.objects.create(owner=self.other, name="Private")
        asset = FileAsset.objects.create(owner=self.user, original_name="brief.txt", size=1, data=b"x")
        response = self.client.patch(f"/api/v1/files/{asset.id}/", {"project": project.id}, format="json")
        self.assertEqual(response.status_code, 400)
        asset.refresh_from_db()
        self.assertIsNone(asset.project_id)

    def test_html_download_preserves_filename_and_attachment_header(self):
        asset = FileAsset.objects.create(
            owner=self.user,
            original_name="prototype.html",
            content_type="text/html",
            size=28,
            data=b"<html><body>Hello</body></html>",
        )
        response = self.client.get(f"/api/v1/files/{asset.id}/download/")
        self.assertEqual(response.status_code, 200)
        self.assertIn("attachment", response["Content-Disposition"])
        self.assertIn("prototype.html", response["Content-Disposition"])
        self.assertEqual(response["Content-Type"], "text/html")

    def test_preview_is_inline_but_sandboxed(self):
        asset = FileAsset.objects.create(
            owner=self.user,
            original_name="preview.html",
            content_type="text/html",
            size=28,
            data=b"<html><body>Hello</body></html>",
        )
        response = self.client.get(f"/api/v1/files/{asset.id}/preview/")
        self.assertEqual(response.status_code, 200)
        self.assertIn("inline", response["Content-Disposition"])
        self.assertIn("sandbox", response["Content-Security-Policy"])
        self.assertNotIn("allow-scripts", response["Content-Security-Policy"])
        self.assertIn("default-src 'none'", response["Content-Security-Policy"])
        self.assertEqual(b"".join(response.streaming_content), b"<html><body>Hello</body></html>")

    def test_nested_folder_can_be_created(self):
        parent = FileFolder.objects.create(owner=self.user, name="Projects")
        response = self.client.post("/api/v1/files/folders/", {"name": "Website", "parent": parent.id}, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["parent"], parent.id)

    def test_folder_cannot_be_moved_inside_its_descendant(self):
        parent = FileFolder.objects.create(owner=self.user, name="Projects")
        child = FileFolder.objects.create(owner=self.user, name="Website", parent=parent)
        response = self.client.patch(
            f"/api/v1/files/folders/{parent.id}/",
            {"parent": child.id},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        parent.refresh_from_db()
        self.assertIsNone(parent.parent_id)

    def test_upload_size_is_limited(self):
        upload = SimpleUploadedFile("large.bin", b"x" * (FileAsset.MAX_FILE_SIZE + 1))
        response = self.client.post("/api/v1/files/", {"upload": upload}, format="multipart")
        self.assertEqual(response.status_code, 400)


    def test_file_listing_exposes_can_manage_for_personal_and_shared_files(self):
        from apps.boxes.models import Box
        from apps.workspaces.models import Workspace, WorkspaceMembership

        personal = FileAsset.objects.create(
            owner=self.user, original_name="personal.txt", size=1, data=b"x",
        )
        workspace = Workspace.objects.create(name="File permissions", created_by=self.user)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.user, role=WorkspaceMembership.OWNER)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.other, role=WorkspaceMembership.MEMBER)
        box = Box.objects.create(owner=self.user, workspace=workspace, name="Shared box")
        shared = FileAsset.objects.create(
            owner=self.user, box=box, original_name="shared.txt", size=1, data=b"x",
        )

        owner_listing = self.client.get("/api/v1/files/")
        owner_permissions = {item["id"]: item["can_manage"] for item in owner_listing.data}
        self.assertTrue(owner_permissions[personal.id])
        self.assertTrue(owner_permissions[shared.id])

        self.client.force_authenticate(self.other)
        member_listing = self.client.get("/api/v1/files/")
        member_permissions = {item["id"]: item["can_manage"] for item in member_listing.data}
        self.assertFalse(member_permissions[shared.id])

    def test_shared_file_creator_cannot_manage_without_admin_role(self):
        from apps.boxes.models import Box
        from apps.workspaces.models import Workspace, WorkspaceMembership

        workspace = Workspace.objects.create(name="Shared files", created_by=self.user)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.user, role=WorkspaceMembership.OWNER)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.other, role=WorkspaceMembership.MEMBER)
        box = Box.objects.create(owner=self.user, workspace=workspace, name="Team box")
        asset = FileAsset.objects.create(
            owner=self.other, box=box, original_name="team.txt", size=1, data=b"x",
        )

        self.client.force_authenticate(self.other)
        denied = self.client.patch(f"/api/v1/files/{asset.id}/", {"box": box.id}, format="json")
        self.assertEqual(denied.status_code, 403)
        denied_delete = self.client.delete(f"/api/v1/files/{asset.id}/")
        self.assertEqual(denied_delete.status_code, 403)
        self.assertTrue(FileAsset.objects.filter(pk=asset.pk).exists())

        self.client.force_authenticate(self.user)
        allowed = self.client.patch(f"/api/v1/files/{asset.id}/", {"box": box.id}, format="json")
        self.assertEqual(allowed.status_code, 200)


    def test_file_owner_can_manage_their_personal_file(self):
        asset = FileAsset.objects.create(
            owner=self.user, original_name="personal.txt", size=1, data=b"x",
        )
        response = self.client.patch(
            f"/api/v1/files/{asset.id}/", {"original_name": "renamed.txt"}, format="json"
        )
        self.assertEqual(response.status_code, 200)


