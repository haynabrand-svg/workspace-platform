from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("workspaces", "0005_designdocument")]

    operations = [
        migrations.AddField(
            model_name="workspace",
            name="members_can_manage_tasks",
            field=models.BooleanField(default=False),
        ),
    ]
