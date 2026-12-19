from datetime import date
from django.db import migrations
from django.utils import timezone


def add_dundee_africa_scholarship(apps, schema_editor):
    Opportunity = apps.get_model("journey", "Opportunity")
    Opportunity.objects.update_or_create(
        title="Vice-Chancellor's Africa Undergraduate Scholarship (September 2027)",
        organization="University of Dundee",
        defaults={
            "category": "scholarship",
            "country": "United Kingdom",
            "summary": "A tuition-fee scholarship for eligible African students starting an eligible full-time, on-campus undergraduate programme at the University of Dundee in September 2027. The award is £2,000 in the entry year and in each subsequent year of study for up to five years, to a maximum of £10,000. Applicants must hold an offer, have International Fee Status, and choose an eligible programme (Medicine and Dentistry are excluded; the programme fee must be at least £19,450). Senegal is listed among eligible countries. The published closing date is 11 October 2027 at 23:59 UK time. There is no separate scholarship application; the Admissions Team reviews eligible applicants.",
            "description": "This award reduces tuition fees; it should not be treated as a full-cost scholarship. Check the programme fee, exclusions, International Fee Status and full terms on the official University of Dundee page. Apply for an eligible undergraduate programme through the university's official admissions process. The university says no separate scholarship application is required.",
            "official_url": "https://www.dundee.ac.uk/scholarships/vice-chancellors-africa-undergraduate-scholarship-september-2027",
            "application_url": "https://www.dundee.ac.uk/undergraduate/how-to-apply",
            "source_name": "University of Dundee — Vice-Chancellor's Africa Undergraduate Scholarship",
            "source_url": "https://www.dundee.ac.uk/scholarships/vice-chancellors-africa-undergraduate-scholarship-september-2027",
            "eligible_countries": ["Africa"],
            "education_levels": ["undergraduate"],
            "fields_of_study": [],
            "academic_requirements": "Applicants must hold an offer for an eligible full-time, on-campus undergraduate programme; Medicine and Dentistry are excluded. The programme fee must be at least £19,450. Applicants must have International Fee Status as determined by the university. Scholarship value: £2,000 per year for up to five years, maximum £10,000. No separate scholarship application is required; the Admissions Team reviews eligibility. Check exclusions and full terms on the official page.",
            "funding": "partial",
            "deadline": date(2027, 10, 11),
            "status": "published",
            "verification_status": "public_source",
            "verification_notes": "Checked against the University of Dundee's official scholarship page. The page lists Senegal among eligible African countries, the award value, entry conditions, exclusions, fee threshold, deadline and automatic consideration. This is a public-source check only; it is not an institutional partnership or endorsement of CampusFlow.",
            "verified_at": timezone.now(),
        },
    )


class Migration(migrations.Migration):
    dependencies = [("journey", "0004_opportunity_verification_levels")]

    operations = [
        migrations.RunPython(add_dundee_africa_scholarship, migrations.RunPython.noop),
    ]
