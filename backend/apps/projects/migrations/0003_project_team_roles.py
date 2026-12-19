from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("projects", "0002_project_workspace")]
    operations = [
        migrations.AddField(
            model_name="project",
            name="team_roles",
            field=models.JSONField(blank=True, default=dict),
        ),
    ]
