from datetime import date
from django.db import migrations
from django.utils import timezone


def add_shanghaitech_summer_lab(apps, schema_editor):
    Opportunity = apps.get_model("journey", "Opportunity")
    Opportunity.objects.update_or_create(
        title="2027 ShanghaiTech Summer Lab for International Students",
        organization="ShanghaiTech University",
        defaults={
            "category": "internship",
            "country": "China",
            "city": "Shanghai",
            "delivery_mode": "in_person",
            "duration_months": 2,
            "program_year": 2027,
            "summary": "A seven-week in-person summer research experience at ShanghaiTech University, starting 5 July 2027. The tuition and registration fees are waived for eligible students from ShanghaiTech partner institutions or institutions by invitation. Applicants must be current non-Chinese undergraduate students, have completed at least one academic year and hold a GPA of at least 3.0/4.0. The application deadline is 1 April 2027. Important: accommodation is not provided and must be arranged independently.",
            "description": "Students work with a ShanghaiTech research group and identify three preferred supervisors. Research areas include physical sciences, materials, chemistry, biology, genomics, neuroscience, intelligent computing, microelectronics, robotics and biomedical engineering. Required documents include an academic transcript, CV and a 400–500-word statement of purpose. If accepted, students receive a visa support document after confirming their offer. A student visa and mandatory comprehensive insurance are required. The university does not provide on-campus accommodation; the official page gives a reference rent of approximately US$500–600 per month near campus. Meals and local living costs are additional.",
            "official_url": "https://shanghaitech.edu.cn/en/2026/1127/c5242a1130278/page.htm",
            "application_url": "https://shanghaitech.edu.cn/en/2026/1127/c5242a1130278/page.htm",
            "source_name": "ShanghaiTech University — 2027 Summer Lab for International Students",
            "source_url": "https://shanghaitech.edu.cn/en/2026/1127/c5242a1130278/page.htm",
            "eligible_countries": ["worldwide"],
            "education_levels": ["undergraduate"],
            "fields_of_study": ["physics", "chemistry", "materials science", "biology", "genomics", "bioinformatics", "neuroscience", "computer science", "microelectronics", "robotics", "biomedical engineering"],
            "academic_requirements": "Must be a current undergraduate student and a non-Chinese national, enrolled at one of ShanghaiTech's partner institutions or an institution by invitation. Must have completed at least one academic year at the home university and have a cumulative GPA of at least 3.0 on a 4.0 scale. Good English communication skills are required; Chinese is optional. The partner-institution or invitation condition must be checked directly with ShanghaiTech before applying.",
            "languages": ["English"],
            "funding": "partial",
            "compensation_type": "unknown",
            "compensation_details": "Tuition and registration fees are waived only for eligible students from partner institutions or institutions by invitation. No on-campus accommodation is provided. The university lists reference off-campus rent of about US$500–600 per month. Meals, local living costs, visa and mandatory insurance must be budgeted separately.",
            "deadline": date(2027, 4, 1),
            "start_date": date(2027, 7, 5),
            "end_date": date(2027, 8, 23),
            "status": "published",
            "verification_status": "public_source",
            "verification_notes": "Checked against ShanghaiTech University's official 30 November 2026 programme page. Seven weeks from 5 July 2027, application deadline 1 April, non-Chinese undergraduate students at partner/invited institutions, at least one year completed, GPA 3.0/4.0, tuition and registration waiver, no accommodation. Public-source verification only; no partnership or endorsement.",
            "verified_at": timezone.now(),
        },
    )


class Migration(migrations.Migration):
    dependencies = [("journey", "0014_add_global_student_competitions")]
    operations = [migrations.RunPython(add_shanghaitech_summer_lab, migrations.RunPython.noop)]
