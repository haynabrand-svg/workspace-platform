from django.conf import settings
from django.db import models
from apps.boxes.models import Box
from apps.projects.models import Project


class FileFolder(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="workspace_file_folders")
    name = models.CharField(max_length=120)
    parent = models.ForeignKey("self", on_delete=models.CASCADE, null=True, blank=True, related_name="children")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]
        constraints = [models.UniqueConstraint(fields=["owner", "parent", "name"], name="unique_file_folder_name_per_parent")]

    def __str__(self):
        return self.name


class FileAsset(models.Model):
    MAX_FILE_SIZE = 5 * 1024 * 1024
    OWNER_QUOTA = 25 * 1024 * 1024

    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="workspace_files")
    folder = models.ForeignKey(FileFolder, on_delete=models.SET_NULL, null=True, blank=True, related_name="files")
    box = models.ForeignKey(Box, on_delete=models.SET_NULL, null=True, blank=True, related_name="files")
    project = models.ForeignKey(Project, on_delete=models.SET_NULL, null=True, blank=True, related_name="files")
    original_name = models.CharField(max_length=255)
    content_type = models.CharField(max_length=150, default="application/octet-stream")
    size = models.PositiveBigIntegerField(default=0)
    data = models.BinaryField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.original_name
