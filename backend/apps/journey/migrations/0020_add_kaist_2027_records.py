from datetime import date
from django.db import migrations
from django.utils import timezone


def add_kaist_2027_records(apps, schema_editor):
    Opportunity = apps.get_model("journey", "Opportunity")
    records = [
        {
            "category": "university",
            "title": "KAIST International Undergraduate Admission — Fall 2027",
            "organization": "Korea Advanced Institute of Science and Technology (KAIST)",
            "country": "South Korea",
            "city": "Daejeon",
            "delivery_mode": "in_person",
            "duration_months": 48,
            "program_year": 2027,
            "summary": "Freshman admission to KAIST's international undergraduate programme for Fall 2027. International candidates must hold foreign citizenship and graduate from high school by 31 August 2027. Students enter without a declared major and choose their major after the second semester. The regular application period runs from 10 November 2026 to 14 January 2027 (6:00 p.m. Korea Standard Time); recommendation letters are due 21 January 2027.",
            "description": "KAIST does not offer transfer admission for international applicants. By enrolment, applicants must not hold degree-seeking status at another university. Applicants with Korean citizenship, including dual citizenship, are not eligible for the international track. Check the official eligibility page and 2027 application timeline carefully. The application portal is operated directly by KAIST.",
            "official_url": "https://admission.kaist.ac.kr/intl-undergraduate/application/ApplicationGuide/ApplicationTimeline",
            "application_url": "https://univapply.kaist.ac.kr/interapply/user/login.do",
            "source_name": "KAIST International Admissions — 2027 Calendar and Eligibility",
            "source_url": "https://admission.kaist.ac.kr/intl-undergraduate/before/sub02",
            "eligible_countries": ["worldwide"],
            "education_levels": ["high_school"],
            "fields_of_study": ["science", "technology", "engineering", "mathematics", "computer science", "physics", "chemistry", "biological sciences"],
            "academic_requirements": "International applicant with foreign citizenship; high school graduation by 31 August 2027 for Fall 2027; no Korean citizenship (including dual citizenship); no transfer admission; applicant must not hold degree-seeking status at another university by enrolment. Submit academic records, recommendation letter and required application documents by the official deadlines.",
            "languages": ["English"],
            "funding": "unknown",
            "deadline": date(2027, 1, 14),
            "status": "published",
            "verification_status": "public_source",
            "verification_notes": "Checked against KAIST's official 2027 application calendar and international eligibility page. Regular application and document deadline is 14 January 2027 at 6 p.m. KST; recommendation letter deadline is 21 January 2027; Fall high-school graduation deadline is 31 August 2027. Public-source verification only; no institutional partnership or endorsement.",
        },
        {
            "category": "scholarship",
            "title": "KAIST International Student Scholarship 2027",
            "organization": "Korea Advanced Institute of Science and Technology (KAIST)",
            "country": "South Korea",
            "city": "Daejeon",
            "delivery_mode": "in_person",
            "duration_months": 48,
            "program_year": 2027,
            "summary": "Automatic scholarship consideration for international undergraduate applicants admitted to KAIST. The published package includes full tuition exemption for eight semesters, a living allowance of KRW 350,000 per month and medical health insurance. There is no separate scholarship application: applicants must select KAIST Scholarship in the Statement of Financial Resources section of the admission application.",
            "description": "The scholarship is awarded to students selected for admission. Recipients must maintain a GPA above 2.7 out of 4.3 at KAIST after their freshman year. The stipend and tuition waiver do not necessarily cover all accommodation, food, travel and personal expenses; review KAIST's current cost-of-attendance page before deciding whether the package meets your budget. The scholarship application period is the same as the admission application period.",
            "official_url": "https://admission.kaist.ac.kr/intl-undergraduate/support/scholarships/kaist",
            "application_url": "https://univapply.kaist.ac.kr/interapply/user/login.do",
            "source_name": "KAIST — International Student Scholarship",
            "source_url": "https://admission.kaist.ac.kr/intl-undergraduate/support/scholarships/kaist",
            "eligible_countries": ["worldwide"],
            "education_levels": ["high_school"],
            "fields_of_study": ["science", "technology", "engineering", "mathematics", "computer science"],
            "academic_requirements": "Applicants to KAIST International Student Admission. Scholarship entitlement follows admission selection. Students must maintain GPA above 2.7/4.3 after the freshman year. Applicants must check KAIST Scholarship in the Statement of Financial Resources section; no separate scholarship form.",
            "languages": ["English"],
            "funding": "partial",
            "award_basis": "automatic",
            "compensation_type": "stipend",
            "compensation_details": "Full tuition exemption for 8 semesters, KRW 350,000 monthly living allowance and medical health insurance. Housing, food, travel and personal costs may remain; review KAIST's published cost-of-attendance figures.",
            "deadline": date(2027, 1, 14),
            "status": "published",
            "verification_status": "public_source",
            "verification_notes": "Checked against KAIST's official scholarship page. It states full tuition exemption for eight semesters, KRW 350,000 monthly living expenses, medical insurance, automatic entitlement upon admission and a GPA requirement above 2.7/4.3 after freshman year. Public-source verification only; no institutional partnership or endorsement.",
        },
    ]
    for row in records:
        Opportunity.objects.update_or_create(title=row["title"], organization=row["organization"], defaults={**row, "verified_at": timezone.now()})


class Migration(migrations.Migration):
    dependencies = [("journey", "0019_add_global_2027_opportunities")]
    operations = [migrations.RunPython(add_kaist_2027_records, migrations.RunPython.noop)]
