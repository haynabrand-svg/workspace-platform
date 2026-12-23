from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("journey", "0005_dundee_africa_scholarship_2027")]

    operations = [
        migrations.AddField(model_name="opportunity", name="city", field=models.CharField(blank=True, max_length=120)),
        migrations.AddField(model_name="opportunity", name="delivery_mode", field=models.CharField(choices=[("in_person", "In person"), ("online", "Online / remote"), ("hybrid", "Hybrid"), ("unknown", "Not specified")], default="unknown", max_length=16)),
        migrations.AddField(model_name="opportunity", name="duration_months", field=models.PositiveSmallIntegerField(blank=True, null=True)),
    ]
