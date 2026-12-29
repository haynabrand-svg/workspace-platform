from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("announcements", "0002_announcementpreference"),
    ]

    operations = [
        migrations.AddField(
            model_name="announcementpreference",
            name="verified_email",
            field=models.EmailField(blank=True, default="", max_length=254),
        ),
        migrations.AddField(
            model_name="announcementpreference",
            name="email_verified_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="announcementpreference",
            name="verification_nonce",
            field=models.CharField(blank=True, default="", max_length=64),
        ),
        migrations.AddField(
            model_name="announcementpreference",
            name="verification_sent_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
    ]
