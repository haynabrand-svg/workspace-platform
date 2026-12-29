from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("workspaces", "0002_studioboard"),
    ]

    operations = [
        migrations.AddField(
            model_name="studioboard",
            name="version",
            field=models.PositiveIntegerField(default=1),
        ),
    ]
