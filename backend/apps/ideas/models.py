from django.conf import settings
from django.db import models


class Idea(models.Model):
    PROPOSED = "proposed"
    DISCUSSING = "discussing"
    ACCEPTED = "accepted"
    CHANGES_REQUESTED = "changes_requested"
    DECLINED = "declined"
    CONVERTED = "converted"
    STATUS_CHOICES = [
        (PROPOSED, "Proposed"),
        (DISCUSSING, "Discussing"),
        (ACCEPTED, "Accepted"),
        (CHANGES_REQUESTED, "Changes requested"),
        (DECLINED, "Declined"),
        (CONVERTED, "Converted to task"),
    ]

    workspace = models.ForeignKey("workspaces.Workspace", on_delete=models.CASCADE, related_name="ideas")
    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="workspace_ideas")
    title = models.CharField(max_length=160)
    description = models.TextField(max_length=5000, blank=True)
    status = models.CharField(max_length=24, choices=STATUS_CHOICES, default=PROPOSED)
    decision_note = models.CharField(max_length=1000, blank=True)
    decision_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="workspace_idea_decisions")
    decision_at = models.DateTimeField(null=True, blank=True)
    linked_task = models.OneToOneField("projects.Task", on_delete=models.SET_NULL, null=True, blank=True, related_name="source_idea")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at", "-created_at"]

    def __str__(self):
        return self.title


class IdeaComment(models.Model):
    idea = models.ForeignKey(Idea, on_delete=models.CASCADE, related_name="comments")
    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="workspace_idea_comments")
    body = models.TextField(max_length=2000)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at", "id"]
