from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="FeedbackSubmission",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("category", models.CharField(choices=[("suggestion", "Suggestion"), ("bug", "Bug report"), ("complaint", "Complaint"), ("other", "Other")], max_length=16)),
                ("title", models.CharField(max_length=140)),
                ("message", models.TextField(max_length=5000)),
                ("status", models.CharField(choices=[("new", "New"), ("in_review", "In review"), ("resolved", "Resolved")], default="new", max_length=16)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("owner", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="workspace_feedback", to=settings.AUTH_USER_MODEL)),
            ],
            options={
                "ordering": ["-created_at", "-id"],
                "indexes": [
                    models.Index(fields=["owner", "-created_at"], name="feedback_owner_created_idx"),
                    models.Index(fields=["status", "-created_at"], name="feedback_status_created_idx"),
                ],
            },
        ),
    ]
