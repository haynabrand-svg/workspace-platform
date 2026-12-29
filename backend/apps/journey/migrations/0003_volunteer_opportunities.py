from django.db import migrations, models
from django.utils import timezone

def add_unv_online_volunteering(apps, schema_editor):
    Opportunity = apps.get_model("journey", "Opportunity")
    Opportunity.objects.update_or_create(
        title="UN Volunteers — Online Volunteering Assignments",
        organization="United Nations Volunteers (UNV)",
        defaults={
            "category": "volunteer",
            "country": "Worldwide (remote)",
            "summary": "Browse task-based remote volunteer assignments supporting UN entities, public institutions and civil-society organizations. Assignments can include research, data, mapping, writing, translation, communications, design, education and technical support. Applicants must be at least 18. Each assignment sets its own skills and selection requirements. Online volunteering is unpaid, can involve up to 20 hours per week and lasts no more than 12 weeks. Opportunities are published continuously; there is no single annual deadline.",
            "description": "Create a candidate profile on the official UN Volunteers Unified Volunteering Platform, filter for online assignments, read each assignment description carefully and apply directly through UNV. CampusFlow does not submit the application. Check the current assignment-specific eligibility, workload and deadline before applying.",
            "official_url": "https://www.unv.org/become-online-volunteer",
            "application_url": "https://app.unv.org/?type=online",
            "source_name": "United Nations Volunteers — Online Volunteering",
            "source_url": "https://www.unv.org/become-online-volunteer",
            "eligible_countries": ["worldwide"],
            "education_levels": [],
            "fields_of_study": ["research", "data", "mapping", "writing", "translation", "communications", "design", "education", "environment", "human rights", "project management", "web development"],
            "academic_requirements": "Minimum age 18. No general academic background is required by UNV for online volunteering; each assignment has its own skills and selection criteria. Up to 20 hours per week for a maximum of 12 weeks. Unpaid.",
            "languages": [],
            "min_age": 18,
            "funding": "unknown",
            "status": "published",
            "verified_at": timezone.now(),
        },
    )

class Migration(migrations.Migration):
    dependencies = [("journey", "0002_seed_initial_catalog")]
    operations = [
        migrations.AlterField(
            model_name="opportunity",
            name="category",
            field=models.CharField(
                choices=[
                    ("university", "University"),
                    ("internship", "Internship"),
                    ("scholarship", "Scholarship"),
                    ("summer_program", "Summer program"),
                    ("competition", "Competition"),
                    ("volunteer", "Volunteer opportunity"),
                ],
                max_length=24,
            ),
        ),
        migrations.RunPython(add_unv_online_volunteering, migrations.RunPython.noop),
    ]
