from django.db import migrations


def populate_award_basis(apps, schema_editor):
    Opportunity = apps.get_model("journey", "Opportunity")
    Opportunity.objects.filter(title="UCL Global Undergraduate Scholarship").update(award_basis="need_based")
    Opportunity.objects.filter(title="Undergraduate Africa Scholarship").update(award_basis="automatic")
    Opportunity.objects.filter(title="Vice-Chancellor's Africa Undergraduate Scholarship (September 2027)").update(award_basis="automatic")
    Opportunity.objects.filter(title="Undergraduate International Excellence Scholarships 2027").update(award_basis="merit_based")
    Opportunity.objects.filter(title="Sophia University New Student / Adachi Scholarships 2027").update(award_basis="need_and_merit")


class Migration(migrations.Migration):
    dependencies = [("journey", "0010_opportunity_award_basis")]
    operations = [migrations.RunPython(populate_award_basis, migrations.RunPython.noop)]
