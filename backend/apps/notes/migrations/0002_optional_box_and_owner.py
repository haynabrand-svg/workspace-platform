from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


def populate_note_owners(apps, schema_editor):
    Note = apps.get_model("notes", "Note")
    for note in Note.objects.select_related("box").iterator():
        note.owner_id = note.box.owner_id
        note.save(update_fields=["owner"])


class Migration(migrations.Migration):
    dependencies = [
        ("boxes", "0001_initial"),
        ("notes", "0001_initial"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.AddField(
            model_name="note",
            name="owner",
            field=models.ForeignKey(
                to=settings.AUTH_USER_MODEL,
                on_delete=django.db.models.deletion.CASCADE,
                related_name="workspace_notes",
                null=True,
            ),
        ),
        migrations.RunPython(populate_note_owners, migrations.RunPython.noop),
        migrations.AlterField(
            model_name="note",
            name="box",
            field=models.ForeignKey(
                to="boxes.box",
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="notes",
                null=True,
                blank=True,
            ),
        ),
        migrations.AlterField(
            model_name="note",
            name="owner",
            field=models.ForeignKey(
                to=settings.AUTH_USER_MODEL,
                on_delete=django.db.models.deletion.CASCADE,
                related_name="workspace_notes",
            ),
        ),
    ]
