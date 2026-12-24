from django.conf import settings
from django.db import models

from apps.boxes.models import Box
from apps.files.models import FileAsset


class Note(models.Model):
    AUDIO_PRIVATE = "private"
    AUDIO_SHARED = "shared"
    AUDIO_VISIBILITY_CHOICES = [(AUDIO_PRIVATE, "Private"), (AUDIO_SHARED, "Shared with Workspace")]

    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="workspace_notes")
    box = models.ForeignKey(
        Box,
        on_delete=models.SET_NULL,
        related_name="notes",
        null=True,
        blank=True,
    )
    audio_file = models.ForeignKey(
        FileAsset,
        on_delete=models.SET_NULL,
        related_name="voice_notes",
        null=True,
        blank=True,
    )
    audio_visibility = models.CharField(max_length=10, choices=AUDIO_VISIBILITY_CHOICES, default=AUDIO_PRIVATE)
    title = models.CharField(max_length=160, default="Untitled note")
    content = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at", "-created_at"]

    def __str__(self):
        return self.title
