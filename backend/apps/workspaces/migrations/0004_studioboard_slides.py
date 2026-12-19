from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("workspaces", "0003_studioboard_version"),
    ]

    operations = [
        migrations.AddField(
            model_name="studioboard",
            name="slides",
            field=models.JSONField(blank=True, default=list),
        ),
    ]
