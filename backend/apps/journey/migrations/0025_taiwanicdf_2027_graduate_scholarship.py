from datetime import date
from django.db import migrations
from django.utils import timezone


def add_taiwanicdf_2027_scholarship(apps, schema_editor):
    Opportunity = apps.get_model("journey", "Opportunity")
    Opportunity.objects.update_or_create(
        title="TaiwanICDF International Higher Education Scholarship 2027 — Master's and PhD",
        organization="Taiwan International Cooperation and Development Fund (TaiwanICDF)",
        defaults={
            "category": "scholarship",
            "country": "Taiwan",
            "city": "Multiple partner universities",
            "delivery_mode": "in_person",
            "program_year": 2027,
            "summary": "A full scholarship for eligible citizens of 52 partner countries, including Senegal, to study selected English-taught Master's and PhD programmes at partner universities in Taiwan. The 2027 application period is 1 December 2026–15 March 2027. Senegalese applicants may apply for graduate programmes; Bachelor's awards are restricted to Taiwan's diplomatic allies.",
            "description": "The scholarship supports eligible tuition and compulsory university fees, a monthly living allowance, designated accommodation, insurance and eligible international airfare. Applicants must choose one of the 35 programmes listed in the 2027 programme guide and satisfy that university's separate admission requirements and deadline. Two applications are required: the TaiwanICDF online scholarship application and the partner university admission application. The 2027 intake is for the fall semester. The scholarship does not cover dependants. Applicants must follow any additional instructions from the Taiwan overseas office responsible for their country.",
            "official_url": "https://www.icdf.org.tw/wSite/ct?ctNode=31563&mp=2&xItem=69337",
            "application_url": "https://web.icdf.org.tw/ICDF_TSP/WelcomeStart.aspx",
            "source_name": "TaiwanICDF — 2027 Scholarship Guidebook and Apply Now",
            "source_url": "https://www.icdf.org.tw/wSite/ct?ctNode=31566&mp=2&xItem=69338",
            "eligible_countries": [
                "Belize", "Guatemala", "Mexico", "Haiti", "Saint Kitts and Nevis",
                "Saint Lucia", "Saint Vincent and the Grenadines", "Argentina", "Bolivia",
                "Brazil", "Colombia", "Ecuador", "Paraguay", "Peru", "Uruguay",
                "Albania", "Bosnia and Herzegovina", "Hungary", "Kosovo", "Latvia",
                "Montenegro", "North Macedonia", "Poland", "Serbia", "Côte d'Ivoire",
                "Djibouti", "Eswatini", "Ethiopia", "Kenya", "Senegal", "South Africa",
                "Somaliland", "Tanzania", "Uganda", "Fiji", "India", "Indonesia", "Laos",
                "Malaysia", "Marshall Islands", "Myanmar", "Palau", "Philippines",
                "Sri Lanka", "Thailand", "Timor-Leste", "Tuvalu", "Vietnam", "Jordan",
                "Mongolia", "Russia", "Türkiye"
            ],
            "education_levels": ["graduate"],
            "fields_of_study": [
                "artificial intelligence", "computer science", "electrical engineering",
                "data analytics", "public health", "health systems", "agriculture",
                "agribusiness", "food technology", "environmental engineering",
                "water resources", "renewable energy", "climate resilience",
                "international management", "public administration", "development",
                "trade", "policy", "education", "human resource development",
                "social research"
            ],
            "academic_requirements": "Applicant must be a citizen of one of the 52 TaiwanICDF beneficiary countries and meet the admission requirements of a participating partner university and selected 2027 programme. Senegal is eligible for Master's and PhD programmes. Bachelor's programmes are only open to citizens of countries marked as Taiwan diplomatic allies in the official country list; Senegal is not marked as an ally and therefore is not eligible for the Bachelor's track. Applicants must submit both a TaiwanICDF scholarship application and a separate partner-university application. Only one TICA university programme may be selected. University-specific academic, language and document requirements apply.",
            "languages": ["English"],
            "funding": "full",
            "award_basis": "merit_based",
            "compensation_type": "stipend",
            "compensation_details": "Full scholarship support for eligible tuition and compulsory university fees, monthly living allowance, designated accommodation, student insurance and eligible international airfare. Exact terms depend on the selected programme and award documents.",
            "deadline": date(2027, 3, 15),
            "status": "published",
            "verification_status": "public_source",
            "verification_notes": "Checked 19 December 2026 against TaiwanICDF's official 2027 scholarship guidebook, country list, eligibility and Apply Now pages. The guide lists Senegal among 52 beneficiary countries; Bachelor's programmes are restricted to diplomatic allies, so Senegalese applicants are eligible for graduate routes only. Application period is 1 December 2026–15 March 2027. The scholarship covers tuition/approved fees, living allowance, accommodation, insurance and eligible airfare. Public-source verification only; no institutional partnership or endorsement.",
            "verified_at": timezone.now(),
        },
    )


class Migration(migrations.Migration):
    dependencies = [("journey", "0024_add_more_global_student_opportunities")]
    operations = [migrations.RunPython(add_taiwanicdf_2027_scholarship, migrations.RunPython.noop)]
