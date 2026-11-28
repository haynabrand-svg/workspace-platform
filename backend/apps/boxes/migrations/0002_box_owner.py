from django.conf import settings
from django.contrib.auth.hashers import make_password
from django.db import migrations, models
import django.db.models.deletion


def assign_legacy_owner(apps, schema_editor):
    User = apps.get_model(*settings.AUTH_USER_MODEL.split("."))
    Box = apps.get_model("boxes", "Box")
    legacy_user, _ = User.objects.get_or_create(
        username="legacy-box-owner",
        defaults={"email": "legacy-box-owner@invalid.local", "password": make_password(None)},
    )
    for box in Box.objects.filter(owner__isnull=True).iterator():
        box.owner_id = legacy_user.pk
        box.save(update_fields=["owner"])


class Migration(migrations.Migration):
    dependencies = [
        ("auth", "0012_alter_user_first_name_max_length"),
        ("boxes", "0001_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="box",
            name="owner",
            field=models.ForeignKey(
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                related_name="boxes",
                to=settings.AUTH_USER_MODEL,
            ),
        ),
        migrations.RunPython(assign_legacy_owner, migrations.RunPython.noop),
        migrations.AlterField(
            model_name="box",
            name="owner",
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.CASCADE,
                related_name="boxes",
                to=settings.AUTH_USER_MODEL,
            ),
        ),
    ]
