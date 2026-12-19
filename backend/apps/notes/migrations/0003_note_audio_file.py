from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [
        ("files", "0001_initial"),
        ("notes", "0002_optional_box_and_owner"),
    ]

    operations = [
        migrations.AddField(
            model_name="note",
            name="audio_file",
            field=models.ForeignKey(
                to="files.fileasset",
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="voice_notes",
                null=True,
                blank=True,
            ),
        ),
    ]
