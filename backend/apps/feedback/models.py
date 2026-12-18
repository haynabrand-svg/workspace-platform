from django.conf import settings
from django.db import models


class FeedbackSubmission(models.Model):
    CATEGORY_CHOICES = [
        ("suggestion", "Suggestion"),
        ("bug", "Bug report"),
        ("complaint", "Complaint"),
        ("other", "Other"),
    ]
    STATUS_CHOICES = [
        ("new", "New"),
        ("in_review", "In review"),
        ("awaiting_user", "Awaiting user"),
        ("resolved", "Resolved"),
        ("declined", "Declined"),
    ]

    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="workspace_feedback")
    category = models.CharField(max_length=16, choices=CATEGORY_CHOICES)
    title = models.CharField(max_length=140)
    message = models.TextField(max_length=5000)
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default="new")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at", "-id"]
        indexes = [
            models.Index(fields=["owner", "-created_at"], name="feedback_owner_created_idx"),
            models.Index(fields=["status", "-created_at"], name="feedback_status_created_idx"),
        ]

    def __str__(self):
        return f"{self.get_category_display()}: {self.title}"


class FeedbackReply(models.Model):
    submission = models.ForeignKey(FeedbackSubmission, on_delete=models.CASCADE, related_name="replies")
    sender = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="feedback_replies")
    message = models.TextField(max_length=5000)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at", "id"]

    def __str__(self):
        return f"Reply to feedback #{self.submission_id}"
