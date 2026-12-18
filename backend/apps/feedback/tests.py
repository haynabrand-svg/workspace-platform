from django.contrib.auth import get_user_model
from rest_framework.test import APIClient, APITestCase

from .models import FeedbackSubmission


class FeedbackSubmissionEndpointTests(APITestCase):
    def setUp(self):
        user_model = get_user_model()
        self.user = user_model.objects.create_user(username="feedback-user", password="test-password-123")
        self.other_user = user_model.objects.create_user(username="feedback-other", password="test-password-123")
        self.staff = user_model.objects.create_user(username="feedback-staff", password="test-password-123", is_staff=True)
        self.client.force_authenticate(self.user)

    def test_user_can_submit_and_read_feedback(self):
        response = self.client.post("/api/v1/feedback/", {
            "category": "suggestion",
            "title": "Add calendar sync",
            "message": "It would help me plan my week.",
        }, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()["status"], "new")
        self.assertEqual(len(self.client.get("/api/v1/feedback/").json()["results"]), 1)

    def test_feedback_is_private_between_users(self):
        FeedbackSubmission.objects.create(owner=self.other_user, category="complaint", title="Private", message="Private details")
        response = self.client.get("/api/v1/feedback/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["results"], [])

    def test_only_staff_can_see_all_submissions(self):
        FeedbackSubmission.objects.create(owner=self.user, category="bug", title="Bug", message="Details")
        FeedbackSubmission.objects.create(owner=self.other_user, category="complaint", title="Complaint", message="Details")
        self.client.force_authenticate(self.staff)
        response = self.client.get("/api/v1/feedback/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()["results"]), 2)
        self.assertTrue(all(item["submitted_by"] for item in response.json()["results"]))

    def test_invalid_feedback_is_rejected(self):
        response = self.client.post("/api/v1/feedback/", {
            "category": "unknown", "title": "", "message": "",
        }, format="json")
        self.assertEqual(response.status_code, 400)

    def test_malformed_feedback_payload_is_rejected(self):
        response = self.client.post("/api/v1/feedback/", ["not", "an", "object"], format="json")
        self.assertEqual(response.status_code, 400)

    def test_feedback_requires_authentication(self):
        response = APIClient().get("/api/v1/feedback/")
        self.assertEqual(response.status_code, 401)
