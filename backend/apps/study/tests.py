from datetime import timedelta

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from .models import Course, StudyItem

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
