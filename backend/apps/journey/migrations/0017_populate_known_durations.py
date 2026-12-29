from django.db import migrations


def add_known_durations(apps, schema_editor):
    Opportunity = apps.get_model("journey", "Opportunity")
    Opportunity.objects.filter(title="AIMI Summer Research Internship 2027").update(duration_months=1)
    Opportunity.objects.filter(title="UN Volunteers — Online Volunteering Assignments").update(duration_months=3)


class Migration(migrations.Migration):
    dependencies = [("journey", "0016_classify_dundee_september_award")]
    operations = [migrations.RunPython(add_known_durations, migrations.RunPython.noop)]
