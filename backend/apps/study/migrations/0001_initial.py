# Generated for CampusFlow School Life module.
import django.conf
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    initial = True

    dependencies = [migrations.swappable_dependency(django.conf.settings.AUTH_USER_MODEL)]

    operations = [
        migrations.CreateModel(
            name="Course",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(max_length=120)),
                ("subject", models.CharField(blank=True, max_length=100)),
                ("instructor", models.CharField(blank=True, max_length=120)),
                ("term", models.CharField(blank=True, max_length=80)),
                ("color", models.CharField(default="#e6efe6", max_length=7)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("owner", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="study_courses", to=django.conf.settings.AUTH_USER_MODEL)),
            ],
            options={"ordering": ["name", "term"]},
        ),
        migrations.CreateModel(
            name="StudyItem",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("title", models.CharField(max_length=180)),
                ("item_type", models.CharField(choices=[("assignment", "Assignment"), ("exam", "Exam"), ("study_session", "Study session"), ("class", "Class"), ("reading", "Reading"), ("deadline", "Deadline"), ("other", "Other")], default="assignment", max_length=20)),
                ("description", models.TextField(blank=True)),
                ("due_date", models.DateField(blank=True, null=True)),
                ("scheduled_at", models.DateTimeField(blank=True, null=True)),
                ("estimated_minutes", models.PositiveSmallIntegerField(blank=True, null=True)),
                ("status", models.CharField(choices=[("todo", "To do"), ("in_progress", "In progress"), ("done", "Done")], default="todo", max_length=20)),
                ("priority", models.CharField(choices=[("low", "Low"), ("normal", "Normal"), ("high", "High")], default="normal", max_length=12)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("course", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="items", to="study.course")),
                ("owner", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="study_items", to=django.conf.settings.AUTH_USER_MODEL)),
            ],
            options={"ordering": ["due_date", "scheduled_at", "created_at"]},
        ),
        migrations.AddConstraint(
            model_name="course",
            constraint=models.UniqueConstraint(fields=("owner", "name", "term"), name="study_course_owner_name_term_uniq"),
        ),
    ]
