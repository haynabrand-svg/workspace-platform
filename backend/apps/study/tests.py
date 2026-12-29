from datetime import timedelta

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from .models import Course, StudyItem, WeeklyStudyGoal

User = get_user_model()


class StudyAPITests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="student", email="student@example.com", password="test-pass")
        self.other = User.objects.create_user(username="other", email="other@example.com", password="test-pass")
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def test_study_data_requires_authentication(self):
        client = APIClient()
        self.assertEqual(client.get("/api/v1/study/courses/").status_code, 401)
        self.assertEqual(client.get("/api/v1/study/summary/").status_code, 401)

    def test_student_can_create_course_and_assignment(self):
        course = self.client.post("/api/v1/study/courses/", {"name":"Environmental Economics","subject":"Economics","term":"Spring 2027"}, format="json")
        self.assertEqual(course.status_code, 201, course.data)
        due = (timezone.localdate() + timedelta(days=3)).isoformat()
        item = self.client.post("/api/v1/study/items/", {"course":course.data["id"],"title":"Read chapter 4","item_type":"assignment","due_date":due,"estimated_minutes":45,"priority":"high"}, format="json")
        self.assertEqual(item.status_code, 201, item.data)
        summary = self.client.get("/api/v1/study/summary/")
        self.assertEqual(summary.data["course_count"], 1)
        self.assertEqual(summary.data["due_this_week"], 1)

    def test_students_cannot_access_each_others_courses_or_items(self):
        course = Course.objects.create(owner=self.other, name="Private course")
        StudyItem.objects.create(owner=self.other, course=course, title="Private assignment")
        self.assertEqual(self.client.get("/api/v1/study/courses/").data, [])
        self.assertEqual(self.client.get("/api/v1/study/items/").data, [])
        response = self.client.post("/api/v1/study/items/", {"course":course.id,"title":"Try another student's course"}, format="json")
        self.assertEqual(response.status_code, 400)


    def test_weekly_class_recurrence_creates_individual_calendar_sessions(self):
        start = timezone.now() + timedelta(days=1)
        repeat_until = (start.date() + timedelta(days=21)).isoformat()
        response = self.client.post(
            "/api/v1/study/items/",
            {
                "title": "Economics lecture",
                "item_type": "class",
                "scheduled_at": start.isoformat(),
                "recurrence": "weekly",
                "repeat_until": repeat_until,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)
        sessions = StudyItem.objects.filter(owner=self.user, title="Economics lecture").order_by("scheduled_at")
        self.assertEqual(sessions.count(), 4)
        dates = list(sessions.values_list("scheduled_at", flat=True))
        self.assertEqual([(dates[i + 1] - dates[i]).days for i in range(3)], [7, 7, 7])

    def test_biweekly_class_recurrence_creates_fortnightly_sessions(self):
        start = timezone.now() + timedelta(days=2)
        response = self.client.post(
            "/api/v1/study/items/",
            {
                "title": "Design seminar",
                "item_type": "class",
                "scheduled_at": start.isoformat(),
                "recurrence": "biweekly",
                "repeat_until": (start.date() + timedelta(days=28)).isoformat(),
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(StudyItem.objects.filter(owner=self.user, title="Design seminar").count(), 3)

    def test_recurring_class_requires_start_time_and_end_date_within_one_year(self):
        missing_start = self.client.post(
            "/api/v1/study/items/",
            {"title": "Class without time", "item_type": "class", "recurrence": "weekly", "repeat_until": (timezone.localdate() + timedelta(days=14)).isoformat()},
            format="json",
        )
        self.assertEqual(missing_start.status_code, 400)
        too_far = self.client.post(
            "/api/v1/study/items/",
            {"title": "Class too far ahead", "item_type": "class", "scheduled_at": timezone.now().isoformat(), "recurrence": "weekly", "repeat_until": (timezone.localdate() + timedelta(days=500)).isoformat()},
            format="json",
        )
        self.assertEqual(too_far.status_code, 400)


    def test_student_can_create_and_update_a_private_weekly_study_goal(self):
        monday = timezone.localdate() - timedelta(days=timezone.localdate().weekday())
        response = self.client.post(
            "/api/v1/study/goals/",
            {"week_start": monday.isoformat(), "target_minutes": 360},
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data["target_minutes"], 360)
        goal = WeeklyStudyGoal.objects.get(owner=self.user, week_start=monday)
        update = self.client.patch(
            f"/api/v1/study/goals/{goal.id}/",
            {"target_minutes": 420},
            format="json",
        )
        self.assertEqual(update.status_code, 200)
        goal.refresh_from_db()
        self.assertEqual(goal.target_minutes, 420)
        self.assertEqual(self.client.get("/api/v1/study/goals/").data[0]["id"], goal.id)

    def test_weekly_study_goal_requires_monday_and_a_realistic_target(self):
        monday = timezone.localdate() - timedelta(days=timezone.localdate().weekday())
        not_monday = monday + timedelta(days=1)
        invalid_day = self.client.post(
            "/api/v1/study/goals/",
            {"week_start": not_monday.isoformat(), "target_minutes": 300},
            format="json",
        )
        self.assertEqual(invalid_day.status_code, 400)
        invalid_target = self.client.post(
            "/api/v1/study/goals/",
            {"week_start": monday.isoformat(), "target_minutes": 10},
            format="json",
        )
        self.assertEqual(invalid_target.status_code, 400)

    def test_weekly_study_goals_are_private_to_each_student(self):
        monday = timezone.localdate() - timedelta(days=timezone.localdate().weekday())
        WeeklyStudyGoal.objects.create(owner=self.other, week_start=monday, target_minutes=600)
        response = self.client.get("/api/v1/study/goals/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data, [])
