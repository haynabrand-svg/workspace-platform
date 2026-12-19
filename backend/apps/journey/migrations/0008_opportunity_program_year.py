from django.db import migrations, models


def backfill_program_year(apps, schema_editor):
    Opportunity = apps.get_model("journey", "Opportunity")
    for item in Opportunity.objects.all():
        year = item.start_date.year if item.start_date else (item.deadline.year if item.deadline else None)
        if year:
            item.program_year = year
            item.save(update_fields=["program_year"])


class Migration(migrations.Migration):
    dependencies = [("journey", "0007_populate_opportunity_locations")]
    operations = [
        migrations.AddField(model_name="opportunity", name="program_year", field=models.PositiveSmallIntegerField(blank=True, null=True)),
        migrations.RunPython(backfill_program_year, migrations.RunPython.noop),
    ]
