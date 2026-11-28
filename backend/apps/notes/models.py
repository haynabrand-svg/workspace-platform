from django.db import models

from apps.boxes.models import Box


class Note(models.Model):
    box = models.ForeignKey(Box, on_delete=models.CASCADE, related_name="notes")
    title = models.CharField(max_length=160, default="Untitled note")
    content = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at", "-created_at"]

    def __str__(self):
        return self.title
