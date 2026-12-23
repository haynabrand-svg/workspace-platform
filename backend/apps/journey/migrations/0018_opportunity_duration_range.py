from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("journey", "0017_populate_known_durations")]
    operations = [
        migrations.AddField(model_name="opportunity", name="duration_min_months", field=models.PositiveSmallIntegerField(blank=True, null=True)),
        migrations.AddField(model_name="opportunity", name="duration_max_months", field=models.PositiveSmallIntegerField(blank=True, null=True)),
    ]
