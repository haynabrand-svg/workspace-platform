from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("journey", "0022_add_more_verified_2027_opportunities")]
    operations = [
        migrations.AlterField(
            model_name="opportunity",
            name="compensation_type",
            field=models.CharField(
                choices=[
                    ("paid", "Paid role"),
                    ("stipend", "Stipend"),
                    ("expenses_covered", "Expenses covered / reimbursed"),
                    ("tuition_waiver", "Tuition fee waiver / discount"),
                    ("unpaid", "Unpaid"),
                    ("unknown", "Not specified"),
                ],
                default="unknown",
                max_length=20,
            ),
        ),
    ]
