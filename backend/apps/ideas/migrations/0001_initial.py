import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True
    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("workspaces", "0001_initial"),
        ("projects", "0003_task_assignee"),
    ]
    operations = [
        migrations.CreateModel(
            name="Idea",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("title", models.CharField(max_length=160)),
                ("description", models.TextField(blank=True, max_length=5000)),
                ("status", models.CharField(choices=[("proposed", "Proposed"), ("discussing", "Discussing"), ("accepted", "Accepted"), ("changes_requested", "Changes requested"), ("declined", "Declined"), ("converted", "Converted to task")], default="proposed", max_length=24)),
                ("decision_note", models.CharField(blank=True, max_length=1000)),
                ("decision_at", models.DateTimeField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("author", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="workspace_ideas", to=settings.AUTH_USER_MODEL)),
                ("decision_by", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="workspace_idea_decisions", to=settings.AUTH_USER_MODEL)),
                ("linked_task", models.OneToOneField(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="source_idea", to="projects.task")),
                ("workspace", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="ideas", to="workspaces.workspace")),
            ],
            options={"ordering": ["-updated_at", "-created_at"]},
        ),
        migrations.CreateModel(
            name="IdeaComment",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("body", models.TextField(max_length=2000)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("author", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="workspace_idea_comments", to=settings.AUTH_USER_MODEL)),
                ("idea", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="comments", to="ideas.idea")),
            ],
            options={"ordering": ["created_at", "id"]},
        ),
    ]
