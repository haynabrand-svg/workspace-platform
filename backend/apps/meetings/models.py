import uuid

from django.conf import settings
from django.db import models


class MeetingRoom(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="meeting_rooms",
    )
    title = models.CharField(max_length=120)
    room_name = models.CharField(max_length=80, unique=True, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        if not self.room_name:
            self.room_name = f"workspace-{self.id.hex}"
        super().save(*args, **kwargs)

    def __str__(self):
        return self.title
