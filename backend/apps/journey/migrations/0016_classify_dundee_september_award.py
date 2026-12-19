from django.db import migrations


def classify_dundee_award(apps, schema_editor):
    Opportunity = apps.get_model("journey", "Opportunity")
    Opportunity.objects.filter(
        title="Vice-Chancellor's Africa Undergraduate Scholarship (September 2027)",
        organization="University of Dundee",
    ).update(award_basis="automatic", verification_status="public_source")


class Migration(migrations.Migration):
    dependencies = [("journey", "0015_add_shanghaitech_summer_lab")]
    operations = [migrations.RunPython(classify_dundee_award, migrations.RunPython.noop)]
