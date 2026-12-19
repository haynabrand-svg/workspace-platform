from django.db import migrations, models


def classify_known_compensation(apps, schema_editor):
    Opportunity = apps.get_model("journey", "Opportunity")
    Opportunity.objects.filter(title__icontains="AScI").update(
        compensation_type="paid",
        compensation_details="Paid full-time research assistant employment; the published 2027 page states a salary of EUR 2,000+ per month depending on study year. A modest travel bonus and possible relocation support are described; verify the current contract and payment conditions.",
    )
    Opportunity.objects.filter(title="UN Volunteers — Online Volunteering Assignments").update(
        compensation_type="unpaid",
        compensation_details="Online volunteering assignments are unpaid. Assignment details and weekly time commitment vary.",
    )


class Migration(migrations.Migration):
    dependencies = [("journey", "0011_populate_scholarship_basis")]
    operations = [
        migrations.AddField(
            model_name="opportunity",
            name="compensation_type",
            field=models.CharField(
                choices=[("paid", "Paid role"), ("stipend", "Stipend"), ("expenses_covered", "Expenses covered / reimbursed"), ("unpaid", "Unpaid"), ("unknown", "Not specified")],
                default="unknown",
                max_length=20,
            ),
        ),
        migrations.AddField(
            model_name="opportunity",
            name="compensation_details",
            field=models.TextField(blank=True),
        ),
        migrations.RunPython(classify_known_compensation, migrations.RunPython.noop),
    ]
