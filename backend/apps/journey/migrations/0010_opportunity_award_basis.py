from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("journey", "0009_add_global_2027_opportunities")]
    operations = [
        migrations.AddField(
            model_name="opportunity",
            name="award_basis",
            field=models.CharField(
                choices=[("need_based", "Need-based"), ("merit_based", "Merit-based"), ("need_and_merit", "Need and merit"), ("automatic", "Automatic consideration"), ("other", "Other"), ("unknown", "Not specified")],
                default="unknown",
                max_length=20,
            ),
        ),
    ]
