from datetime import date
from django.db import migrations
from django.utils import timezone


def add_global_2027_opportunities(apps, schema_editor):
    Opportunity = apps.get_model("journey", "Opportunity")
    records = [
        {
            "category": "internship",
            "title": "AScI International Summer Research Programme 2027",
            "organization": "Aalto University Science Institute",
            "country": "Finland",
            "city": "Espoo",
            "delivery_mode": "in_person",
            "duration_months": 3,
            "program_year": 2027,
            "summary": "A 12-week, on-campus summer research employment programme at Aalto University in Espoo. The 2027 call opens 7 January and closes 31 January 2027. It is open to current Bachelor's or Master's students and people who graduated with one of those degrees at the end of the previous academic year or later. The university recommends applicants be at least in their second year. Selected participants are employed as full-time researchers on a regular salary; travel bonuses and relocation support may also apply. Applicants must check the project list for subject-specific requirements.",
            "description": "Applications require a motivation letter, CV, official university transcript, a recommendation letter and evidence of English ability. The transcript and supporting documents must be combined into one PDF. Applicants may rank up to three projects. The positions are in person at Aalto's Otaniemi campus; remote participation is not available. Check the official FAQ and project list before applying. Visa and initial relocation costs may need to be arranged before salary or travel support is paid.",
            "official_url": "https://www.aalto.fi/en/aalto-university-science-institute-asci/how-to-apply-for-the-asci-international-summer-research-programme",
            "application_url": "https://www.aalto.fi/en/aalto-university-science-institute-asci/how-to-apply-for-the-asci-international-summer-research-programme",
            "source_name": "Aalto University Science Institute — How to apply and FAQ",
            "source_url": "https://www.aalto.fi/en/aalto-university-science-institute-asci/how-to-apply-for-the-asci-international-summer-research-programme",
            "eligible_countries": ["worldwide"],
            "education_levels": ["undergraduate", "graduate"],
            "fields_of_study": ["science", "engineering", "computer science", "research", "technology"],
            "academic_requirements": "Applicants must be current Bachelor's or Master's students, or have graduated with a Bachelor's or Master's degree at the end of the previous academic year (approximately May) or later. A second year of university study is recommended. Project-specific knowledge requirements apply. Required documents include CV, university transcript, motivation letter, recommendation letter and evidence of English skills.",
            "languages": ["English"],
            "funding": "partial",
            "deadline": date(2027, 1, 31),
            "status": "published",
            "verification_status": "public_source",
            "verification_notes": "Checked against Aalto University's official 2027 application page and FAQ. The call is 7–31 January 2027, programme lasts 12 weeks in June–August, positions are in person in Espoo, current/recent Bachelor's or Master's students may apply, and selected participants are employed on a regular salary. Travel bonus/relocation support details should be checked in the current offer. Public-source verification only; no institutional partnership or endorsement.",
        },
        {
            "category": "scholarship",
            "title": "Undergraduate International Excellence Scholarships 2027",
            "organization": "University of Leeds",
            "country": "United Kingdom",
            "city": "Leeds",
            "delivery_mode": "in_person",
            "program_year": 2027,
            "summary": "Tuition-fee discounts for eligible international students starting an undergraduate degree in September 2027. Awards include £3,000, £6,000 or £16,000 for the first year, or a three-year award worth up to £8,000 per year. Applicants must hold a conditional or unconditional offer for an eligible course, be entering Year 1, and be self-funded or partially funded. The final scholarship decision and award amount are determined by the university.",
            "description": "A separate scholarship application is required by 11 April 2027. Applicants must demonstrate strong academic results and extracurricular/personal skills and explain why Leeds fits their ambitions. Medicine and Dentistry are excluded. The award is a tuition fee reduction only and does not cover living costs or accommodation. Check the official course exclusions and terms before applying.",
            "official_url": "https://www.leeds.ac.uk/scholarship/15/undergraduate-international-excellence-scholarships-2027",
            "application_url": "https://www.leeds.ac.uk/scholarship/15/undergraduate-international-excellence-scholarships-2027",
            "source_name": "University of Leeds — Undergraduate International Excellence Scholarships 2027",
            "source_url": "https://www.leeds.ac.uk/scholarship/15/undergraduate-international-excellence-scholarships-2027",
            "eligible_countries": ["international"],
            "education_levels": ["undergraduate"],
            "fields_of_study": [],
            "academic_requirements": "International fee status; conditional or unconditional offer for an eligible undergraduate course starting September 2027; entering Year 1; self-funded or partially funded; strong academic track record and extracurricular/personal skills. Medicine and Dentistry are excluded.",
            "languages": ["English"],
            "funding": "partial",
            "deadline": date(2027, 4, 11),
            "status": "published",
            "verification_status": "public_source",
            "verification_notes": "Checked against the University of Leeds official 2027 scholarship page, including award values, eligibility, exclusions and deadline. This is a tuition fee discount, not a full-cost scholarship. Public-source verification only; no institutional partnership or endorsement.",
        },
        {
            "category": "scholarship",
            "title": "Sophia University New Student / Adachi Scholarships 2027",
            "organization": "Sophia University",
            "country": "Japan",
            "city": "Tokyo",
            "delivery_mode": "in_person",
            "duration_months": 12,
            "program_year": 2027,
            "summary": "Tuition support for eligible students applying to Sophia University's 2027 undergraduate or graduate entrance examinations. The New Student Scholarship may cover the full, one-half or one-third of tuition. Applicants from Southeast Asia and Africa, including Senegal, who apply for the New Student Scholarship are also automatically considered for the Benefactors' (Adachi) Scholarship, which may cover tuition and the Education Enhancement Fee. The award covers the first two semesters only and does not cover entrance or enrollment fees.",
            "description": "Applicants should have excellent grades and financial hardship affecting their studies, choose Sophia as their first-choice university, and hold a Student residence status at the time of admission. Scholarship application periods differ by admissions programme and are strict; there is no single universal deadline in the guideline. Check the current programme-specific application period and mailing requirements on the official scholarship page and 2027 guidelines. This is not a full living-cost or travel scholarship.",
            "official_url": "https://piloti.sophia.ac.jp/eng/scholarships1/scholarship_e0005/",
            "application_url": "https://piloti.sophia.ac.jp/eng/scholarships1/scholarship_e0005/",
            "source_name": "Sophia University — 2027 Scholarship Application Guidelines",
            "source_url": "https://piloti.sophia.ac.jp/assets/uploads/2026/05/27_03a_procedure_intl_students_eng_uggraduate.pdf",
            "eligible_countries": ["worldwide"],
            "education_levels": ["undergraduate", "graduate"],
            "fields_of_study": [],
            "academic_requirements": "Applicants must apply for a 2027 Sophia University undergraduate or graduate entrance examination, have excellent grades, demonstrate financial hardship, name Sophia as their first-choice university and hold a Student residence status at admission. Senegal is included in the Southeast Asia/Africa country list for automatic consideration for the Adachi Scholarship when applying for the New Student Scholarship.",
            "languages": [],
            "funding": "unknown",
            "deadline": None,
            "status": "published",
            "verification_status": "public_source",
            "verification_notes": "Checked against Sophia University's official 2027 scholarship guideline PDF and official scholarship page. The application window varies by admission programme; no universal deadline is stated. Award covers tuition-related fees for the first two semesters, not entrance/enrollment fees. Public-source verification only; no institutional partnership or endorsement.",
        },
    ]
    for row in records:
        title = row["title"]
        organization = row["organization"]
        Opportunity.objects.update_or_create(title=title, organization=organization, defaults={**row, "verified_at": timezone.now()})


class Migration(migrations.Migration):
    dependencies = [("journey", "0008_opportunity_program_year")]
    operations = [migrations.RunPython(add_global_2027_opportunities, migrations.RunPython.noop)]
