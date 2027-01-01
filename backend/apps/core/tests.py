from django.contrib.auth import get_user_model
from django.test import SimpleTestCase
from rest_framework.test import APIClient, APITestCase

from apps.boxes.models import Box
from apps.files.models import FileAsset, FileFolder
from apps.notes.models import Note
from apps.pages.models import Page
from apps.projects.models import Project, Task
from apps.study.models import StudyItem
from apps.workspaces.models import Workspace, WorkspaceMembership


class HealthCheckTests(SimpleTestCase):
    def test_health_endpoint_returns_ok(self):
        response = self.client.get("/api/v1/health/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json(),
            {"status": "ok", "service": "workspace-platform-api"},
        )

    def test_health_endpoint_rejects_post(self):
        response = self.client.post("/api/v1/health/")
        self.assertEqual(response.status_code, 405)


class OverviewEndpointTests(APITestCase):
    def setUp(self):
        user_model = get_user_model()
        self.user = user_model.objects.create_user(username="overview-user", password="test-password-123")
        self.other_user = user_model.objects.create_user(username="other-user", password="test-password-123")
        self.client.force_authenticate(self.user)

    def test_overview_returns_counts_and_only_recent_items(self):
        box = Box.objects.create(owner=self.user, name="Main Box")
        for index in range(6):
            Note.objects.create(owner=self.user, box=box, title=f"Note {index}", content="n" * 500)
            Page.objects.create(owner=self.user, box=box, title=f"Page {index}", content="p" * 500)

        response = self.client.get("/api/v1/overview/")

        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertEqual(payload["counts"], {"boxes": 1, "notes": 6, "pages": 6, "projects": 0, "tasks": 0, "tasks_done": 0, "tasks_in_progress": 0, "tasks_overdue": 0, "deadlines_due_soon": 0, "task_completion_percent": 0})
        self.assertEqual(len(payload["boxes"]), 1)
        self.assertEqual(len(payload["notes"]), 4)
        self.assertEqual(len(payload["pages"]), 4)
        self.assertLessEqual(len(payload["notes"][0]["content"]), 180)
        self.assertLessEqual(len(payload["pages"][0]["content"]), 180)

    def test_overview_only_includes_current_users_data(self):
        Box.objects.create(owner=self.other_user, name="Private Box")
        Note.objects.create(owner=self.other_user, title="Private Note")
        Page.objects.create(owner=self.other_user, title="Private Page")

        response = self.client.get("/api/v1/overview/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["counts"], {"boxes": 0, "notes": 0, "pages": 0, "projects": 0, "tasks": 0, "tasks_done": 0, "tasks_in_progress": 0, "tasks_overdue": 0, "deadlines_due_soon": 0, "task_completion_percent": 0})
        self.assertEqual(response.json()["boxes"], [])
        self.assertEqual(response.json()["notes"], [])
        self.assertEqual(response.json()["pages"], [])


    def test_overview_reports_task_completion_and_overdue_metrics(self):
        from datetime import timedelta
        from django.utils import timezone

        project = Project.objects.create(owner=self.user, name="Study project")
        Task.objects.create(project=project, title="Done", status="done")
        Task.objects.create(project=project, title="In progress", status="in_progress")
        Task.objects.create(project=project, title="Late", due_date=timezone.localdate() - timedelta(days=1))

        response = self.client.get("/api/v1/overview/")
        counts = response.json()["counts"]

        self.assertEqual(counts["projects"], 1)
        self.assertEqual(counts["tasks"], 3)
        self.assertEqual(counts["tasks_done"], 1)
        self.assertEqual(counts["tasks_in_progress"], 1)
        self.assertEqual(counts["tasks_overdue"], 1)
        self.assertEqual(counts["task_completion_percent"], 33)

    def test_overview_includes_due_soon_and_overdue_project_deadline_alerts(self):
        from datetime import timedelta
        from django.utils import timezone
        today=timezone.localdate()
        project=Project.objects.create(owner=self.user,name="Team project",due_date=today+timedelta(days=3))
        Task.objects.create(project=project,title="Prepare slides",due_date=today+timedelta(days=2),assignee=self.user)
        Task.objects.create(project=project,title="Late task",due_date=today-timedelta(days=1))
        StudyItem.objects.create(owner=self.user,title="Economics exam",item_type="exam",due_date=today+timedelta(days=4))
        response=self.client.get("/api/v1/overview/")
        self.assertEqual(response.status_code,200)
        alerts=response.data["deadline_alerts"]
        self.assertEqual(len(alerts),4)
        self.assertTrue(any(item["title"]=="Late task" and item["is_overdue"] for item in alerts))
        self.assertTrue(any(item["title"]=="Prepare slides" and not item["is_overdue"] for item in alerts))
        self.assertTrue(any(item["type"]=="project" and item["title"]=="Team project" for item in alerts))
        self.assertTrue(any(item["type"]=="academic" and item["title"]=="Economics exam" for item in alerts))
        self.assertEqual(response.data["counts"]["deadlines_due_soon"],3)

    def test_overview_requires_authentication(self):
        response = APIClient().get("/api/v1/overview/")
        self.assertEqual(response.status_code, 401)


class GlobalSearchEndpointTests(APITestCase):
    def setUp(self):
        user_model = get_user_model()
        self.user = user_model.objects.create_user(username="search-user", password="test-password-123")
        self.other_user = user_model.objects.create_user(username="search-other", password="test-password-123")
        self.client.force_authenticate(self.user)

    def test_search_finds_owned_content_across_modules(self):
        box = Box.objects.create(owner=self.user, name="Solar Box", description="Energy research")
        project = Project.objects.create(owner=self.user, box=box, name="Solar Project")
        task = Task.objects.create(project=project, title="Review solar panels")
        Page.objects.create(owner=self.user, title="Solar notes", content="Research findings")
        Note.objects.create(owner=self.user, title="Solar idea", content="Clean energy")
        folder = FileFolder.objects.create(owner=self.user, name="Solar research")
        asset = FileAsset.objects.create(owner=self.user, folder=folder, original_name="solar-report.pdf", content_type="application/pdf", size=4, data=b"data")

        response = self.client.get("/api/v1/search/?q=solar")

        self.assertEqual(response.status_code, 200)
        found_types = {item["type"] for item in response.json()["results"]}
        self.assertTrue({"box", "project", "task", "page", "note", "file"}.issubset(found_types))
        by_type = {item["type"]: item for item in response.json()["results"]}
        self.assertEqual(by_type["task"]["url"], f"/projects?project={project.pk}&task={task.pk}")
        self.assertEqual(by_type["file"]["url"], f"/files?folder={folder.pk}&file={asset.pk}")

    def test_search_includes_projects_and_tasks_from_shared_workspaces(self):
        from apps.projects.models import Project, Task

        workspace = Workspace.objects.create(name="Shared workspace", created_by=self.other_user)
        WorkspaceMembership.objects.create(workspace=workspace, user=self.user, role=WorkspaceMembership.MEMBER)
        project = Project.objects.create(owner=self.other_user, workspace=workspace, name="Shared solar project")
        task = Task.objects.create(project=project, title="Shared solar task")

        response = self.client.get("/api/v1/search/?q=shared%20solar")

        self.assertEqual(response.status_code, 200)
        by_type = {item["type"]: item for item in response.json()["results"]}
        self.assertIn("project", by_type)
        self.assertIn("task", by_type)
        self.assertEqual(by_type["project"]["url"], f"/projects?project={project.pk}")
        self.assertEqual(by_type["task"]["url"], f"/projects?project={project.pk}&task={task.pk}")

    def test_search_never_returns_another_users_content(self):
        Box.objects.create(owner=self.other_user, name="Secret solar box")
        Note.objects.create(owner=self.other_user, title="Secret solar note")
        Project.objects.create(owner=self.other_user, name="Secret solar project")

        response = self.client.get("/api/v1/search/?q=solar")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["count"], 0)

    def test_search_type_filter_and_short_query(self):
        Box.objects.create(owner=self.user, name="Solar Box")
        Note.objects.create(owner=self.user, title="Solar note")

        response = self.client.get("/api/v1/search/?q=solar&type=note")
        self.assertEqual({item["type"] for item in response.json()["results"]}, {"note"})

        short_response = self.client.get("/api/v1/search/?q=s")
        self.assertEqual(short_response.json()["results"], [])

    def test_profile_onboarding_preference_is_saved_and_private(self):
        response = self.client.put(
            "/api/v1/preferences/profile-onboarding/",
            {"value": {"study_level": "undergraduate", "starting_priority": "studies"}},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["value"]["study_level"], "undergraduate")
        self.client.force_authenticate(self.other_user)
        other_response = self.client.get("/api/v1/preferences/profile-onboarding/")
        self.assertIsNone(other_response.data["value"])

    def test_search_requires_authentication(self):
        response = APIClient().get("/api/v1/search/?q=solar")
        self.assertEqual(response.status_code, 401)

    def test_search_rejects_unknown_type(self):
        response = self.client.get("/api/v1/search/?q=solar&type=unknown")
        self.assertEqual(response.status_code, 400)


class ActivityTimelineTests(APITestCase):
    def setUp(self):
        user_model = get_user_model()
        self.user = user_model.objects.create_user(username="activity-user", password="test-password-123")
        self.other_user = user_model.objects.create_user(username="activity-other", password="test-password-123")
        self.client.force_authenticate(self.user)

    def test_create_update_and_delete_are_recorded(self):
        from apps.core.models import ActivityEvent

        box = Box.objects.create(owner=self.user, name="Research Box")
        box.name = "Updated Research Box"
        box.save()
        box_id = box.pk
        box.delete()

        events = list(ActivityEvent.objects.filter(owner=self.user).order_by("created_at", "id"))
        self.assertEqual([event.event_type for event in events], ["created", "updated", "deleted"])
        self.assertEqual(events[-1].title, "Updated Research Box")
        self.assertEqual(events[-1].url, f"/boxes/{box_id}")

    def test_overview_activity_is_owner_scoped_and_includes_deep_links(self):
        from apps.core.models import ActivityEvent

        own_box = Box.objects.create(owner=self.user, name="My Box")
        other_box = Box.objects.create(owner=self.other_user, name="Private Box")
        self.assertTrue(ActivityEvent.objects.filter(owner=self.user).exists())
        self.assertTrue(ActivityEvent.objects.filter(owner=self.other_user).exists())

        response = self.client.get("/api/v1/overview/")

        self.assertEqual(response.status_code, 200)
        activity = response.json()["activity"]
        self.assertEqual(len(activity), 1)
        self.assertEqual(activity[0]["title"], own_box.name)
        self.assertEqual(activity[0]["url"], f"/boxes/{own_box.pk}")
        self.assertNotIn(other_box.name, [event["title"] for event in activity])

    def test_activity_is_limited_to_twelve_latest_events(self):
        from apps.core.models import ActivityEvent

        for index in range(15):
            Box.objects.create(owner=self.user, name=f"Box {index}")

        response = self.client.get("/api/v1/overview/")

        self.assertEqual(len(response.json()["activity"]), 12)
        self.assertEqual(response.json()["activity"][0]["title"], "Box 14")

    def test_activity_requires_authentication(self):
        response = APIClient().get("/api/v1/overview/")
        self.assertEqual(response.status_code, 401)


class UserPreferenceEndpointTests(APITestCase):
    def setUp(self):
        user_model = get_user_model()
        self.user = user_model.objects.create_user(username="preference-user", password="test-password-123")
        self.other_user = user_model.objects.create_user(username="preference-other", password="test-password-123")
        self.client.force_authenticate(self.user)

    def test_user_can_save_and_read_own_layout_preference(self):
        payload = {"order": ["welcome", "recent-notes"], "hidden": ["activity"]}
        saved = self.client.put(
            "/api/v1/preferences/overview-layout/",
            {"value": payload},
            format="json",
        )
        self.assertEqual(saved.status_code, 200)
        self.assertEqual(saved.json()["value"], payload)

        loaded = self.client.get("/api/v1/preferences/overview-layout/")
        self.assertEqual(loaded.status_code, 200)
        self.assertEqual(loaded.json()["value"], payload)

    def test_preferences_are_isolated_between_users(self):
        self.client.put(
            "/api/v1/preferences/overview-layout/",
            {"value": {"hidden": ["activity"]}},
            format="json",
        )
        self.client.force_authenticate(self.other_user)
        response = self.client.get("/api/v1/preferences/overview-layout/")
        self.assertEqual(response.status_code, 200)
        self.assertIsNone(response.json()["value"])

    def test_unknown_key_and_invalid_value_are_rejected(self):
        unknown = self.client.get("/api/v1/preferences/unknown/")
        invalid = self.client.put(
            "/api/v1/preferences/overview-layout/",
            {"value": ["not", "an", "object"]},
            format="json",
        )
        self.assertEqual(unknown.status_code, 404)
        self.assertEqual(invalid.status_code, 400)

    def test_oversized_preference_is_rejected(self):
        response = self.client.put(
            "/api/v1/preferences/overview-layout/",
            {"value": {"data": "x" * (33 * 1024)}},
            format="json",
        )
        self.assertEqual(response.status_code, 413)

    def test_preferences_require_authentication(self):
        response = APIClient().get("/api/v1/preferences/overview-layout/")
        self.assertEqual(response.status_code, 401)

    def test_theme_and_focus_preferences_are_supported(self):
        theme = self.client.put(
            "/api/v1/preferences/page-themes/",
            {"value": {"overview": {"background": "#ffffff", "accent": "#000000", "image": ""}}},
            format="json",
        )
        focus = self.client.put(
            "/api/v1/preferences/focus-mode/",
            {"value": {"enabled": True}},
            format="json",
        )
        notifications = self.client.put(
            "/api/v1/preferences/notification-center/",
            {"value": {"activity": True, "deadlines": False, "readIds": ["activity-1"]}},
            format="json",
        )
        self.assertEqual(theme.status_code, 200)
        self.assertEqual(focus.status_code, 200)
        self.assertEqual(notifications.status_code, 200)
        self.assertEqual(notifications.data["value"]["readIds"], ["activity-1"])


class CampusFlowAdminOverviewTests(APITestCase):
    def setUp(self):
        from django.utils import timezone
        from datetime import timedelta
        user_model = get_user_model()
        self.user = user_model.objects.create_user(username="admin-overview-user", password="test-password-123")
        self.staff = user_model.objects.create_user(username="admin-overview-staff", password="test-password-123", is_staff=True)
        self.recent_user = user_model.objects.create_user(username="admin-overview-recent", password="test-password-123")
        user_model.objects.filter(pk=self.recent_user.pk).update(
            date_joined=timezone.now() - timedelta(days=2),
            last_login=timezone.now() - timedelta(days=1),
        )
        from apps.feedback.models import FeedbackSubmission
        FeedbackSubmission.objects.create(owner=self.user, category="suggestion", title="Calendar", message="Please add calendar sync.")
        FeedbackSubmission.objects.create(owner=self.recent_user, category="bug", title="Issue", message="A bug.", status="resolved")

    def test_admin_overview_is_staff_only(self):
        self.client.force_authenticate(self.user)
        denied = self.client.get("/api/v1/admin/overview/")
        self.assertEqual(denied.status_code, 403)
        self.client.force_authenticate(self.staff)
        allowed = self.client.get("/api/v1/admin/overview/")
        self.assertEqual(allowed.status_code, 200)
        self.assertGreaterEqual(allowed.data["users"]["total"], 3)
        self.assertGreaterEqual(allowed.data["users"]["active_7_days"], 1)
        self.assertEqual(allowed.data["feedback"]["total"], 2)
        self.assertEqual(allowed.data["feedback"]["new"], 1)
        self.assertEqual(allowed.data["feedback"]["resolved"], 1)
        self.assertFalse(allowed.data["forecast"]["available"])
        self.assertTrue(any(member["username"] == self.staff.username for member in allowed.data["staff_accounts"]))
        self.assertEqual(len(allowed.data["users"]["registration_trend_14_days"]), 14)

    def test_admin_overview_requires_authentication(self):
        response = APIClient().get("/api/v1/admin/overview/")
        self.assertEqual(response.status_code, 401)
