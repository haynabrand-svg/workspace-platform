from django.conf import settings
from django.db import models


class ActivityEvent(models.Model):
    EVENT_CHOICES = [
        ("created", "Created"),
        ("updated", "Updated"),
        ("deleted", "Deleted"),
    ]

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="workspace_activity",
    )
    event_type = models.CharField(max_length=12, choices=EVENT_CHOICES)
    object_type = models.CharField(max_length=20)
    object_id = models.PositiveBigIntegerField()
    title = models.CharField(max_length=255)
    url = models.CharField(max_length=500)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]
        indexes = [
            models.Index(fields=["owner", "-created_at"], name="activity_owner_created_idx"),
        ]

    def __str__(self):
        return f"{self.get_event_type_display()} {self.object_type}: {self.title}"


class UserPreference(models.Model):
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="workspace_preferences",
    )
    key = models.SlugField(max_length=64)
    value = models.JSONField(default=dict)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["owner", "key"], name="unique_user_preference_key"),
        ]
        indexes = [
            models.Index(fields=["owner", "key"], name="preference_owner_key_idx"),
        ]

    def __str__(self):
        return f"{self.owner_id}: {self.key}"
