from django.conf import settings
from django.db import models


class ReleaseAnnouncement(models.Model):
    STATUS_DRAFT = "draft"
    STATUS_CHOICES = [(STATUS_DRAFT, "Draft")]

    subject = models.CharField(max_length=180)
    message = models.TextField(max_length=12000)
    release_date = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=12, choices=STATUS_CHOICES, default=STATUS_DRAFT)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="release_announcements",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at", "-id"]

    def __str__(self):
        return self.subject


class AnnouncementPreference(models.Model):
    owner = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="announcement_preference",
    )
    product_updates_opt_in = models.BooleanField(default=False)
    opted_in_at = models.DateTimeField(null=True, blank=True)
    verified_email = models.EmailField(blank=True, default="")
    email_verified_at = models.DateTimeField(null=True, blank=True)
    verification_nonce = models.CharField(max_length=64, blank=True, default="")
    verification_sent_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Announcement preferences for user {self.owner_id}"
