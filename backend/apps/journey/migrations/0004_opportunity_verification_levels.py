from django.db import migrations, models


def classify_existing_opportunities(apps, schema_editor):
    Opportunity = apps.get_model("journey", "Opportunity")
    Opportunity.objects.filter(verified_at__isnull=False).update(verification_status="public_source")
    Opportunity.objects.filter(verified_at__isnull=True).update(verification_status="unverified")


class Migration(migrations.Migration):
    dependencies = [("journey", "0003_volunteer_opportunities")]

    operations = [
        migrations.AddField(
            model_name="opportunity",
            name="verification_status",
            field=models.CharField(
                choices=[
                    ("unverified", "Not verified"),
                    ("public_source", "Checked against public official source"),
                    ("institution_confirmed", "Confirmed by institution"),
                    ("partner_confirmed", "Confirmed through institutional partnership"),
                ],
                default="unverified",
                max_length=24,
            ),
        ),
        migrations.AddField(
            model_name="opportunity",
            name="verification_notes",
            field=models.TextField(blank=True),
        ),
        migrations.RunPython(classify_existing_opportunities, migrations.RunPython.noop),
    ]
