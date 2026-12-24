from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("notes", "0003_note_audio_file")]

    operations = [
        migrations.AddField(
            model_name="note",
            name="audio_visibility",
            field=models.CharField(
                choices=[("private", "Private"), ("shared", "Shared with Workspace")],
                default="private",
                max_length=10,
            ),
        ),
    ]
