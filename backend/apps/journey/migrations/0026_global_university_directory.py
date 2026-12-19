from datetime import date
from django.db import migrations
from django.utils import timezone


def seed_global_university_directory(apps, schema_editor):
    Opportunity = apps.get_model("journey", "Opportunity")
    rows = [
        ("National University of Singapore", "Singapore", "Singapore", "https://www.nus.edu.sg/oam/admissions/admissions", ["business", "engineering", "science", "arts", "computing", "law", "design"], "NUS publishes undergraduate admissions information for international qualifications. Application periods and requirements depend on the qualification and programme."),
        ("Nanyang Technological University", "Singapore", "Singapore", "https://www.ntu.edu.sg/undergraduate/admissions", ["business", "engineering", "science", "humanities", "communication", "education", "computing"], "NTU offers a broad undergraduate portfolio. International qualification routes, subject prerequisites, English requirements and application windows vary by qualification and programme."),
        ("Singapore Management University", "Singapore", "Singapore", "https://admissions.smu.edu.sg/admissions-requirements/international-and-other-qualifications", ["business", "economics", "accountancy", "law", "social science", "computing"], "SMU's international admissions page describes accepted qualifications, requirements and the current application timeline. Programme-specific criteria and interview requirements may apply."),
        ("Singapore University of Technology and Design", "Singapore", "Singapore", "https://www.sutd.edu.sg/admissions/undergraduate/", ["design", "engineering", "technology", "architecture", "computer science", "innovation"], "SUTD publishes undergraduate admissions routes for international qualifications. Its admissions process considers academic preparation and other evidence; check programme and qualification details."),
        ("Tsinghua University", "China", "Beijing", "https://international.join-tsinghua.edu.cn/", ["engineering", "science", "economics", "management", "humanities", "law", "computer science"], "Tsinghua's international undergraduate admissions site publishes eligibility, programme and application information. Teaching language varies by division and programme; check the current international applicant guide."),
        ("Peking University", "China", "Beijing", "https://isd.pku.edu.cn/en/detail.php?id=890", ["humanities", "social sciences", "economics", "management", "science", "engineering", "information technology"], "Peking University's international undergraduate admissions information describes the 2027 entrance-examination route and application process. Applicants must follow the current official guide and examination requirements."),
        ("Zhejiang University", "China", "Hangzhou", "https://iczu.zju.edu.cn/admissionsen/95565/list.htm", ["economics", "management", "engineering", "science", "agriculture", "humanities", "sustainable cities"], "Zhejiang University publishes its 2027 international undergraduate programme guide and separate Chinese-taught and English-taught programme catalogues. Teaching language and requirements vary by programme."),
        ("The Chinese University of Hong Kong, Shenzhen", "China", "Shenzhen", "https://intladmissions.cuhk.edu.cn/en", ["business", "economics", "science", "engineering", "humanities", "data science"], "CUHK-Shenzhen's international undergraduate admissions site provides programme, eligibility, fees, scholarship and application-round information. Its admissions calendar and accepted qualifications should be checked directly."),
        ("Sciences Po", "France", "Paris", "https://www.sciencespo.fr/admissions/en/undergraduate/foreign-secondary-schools/", ["political science", "international relations", "economics", "law", "history", "sociology", "management"], "Sciences Po provides an international admissions pathway for applicants with foreign secondary-school qualifications. The process, campus choices, deadlines and scholarship rules are described on the official admissions page."),
        ("Waseda University", "Japan", "Tokyo", "https://www.waseda.jp/inst/admission/en/undergraduate/english/", ["political science", "economics", "business", "social sciences", "engineering", "international liberal studies"], "Waseda offers English-based undergraduate programmes at several schools. Application periods and required documents differ by school and educational system; Japanese proficiency is not required for the English-based route."),
        ("Ritsumeikan University", "Japan", "Kyoto", "https://en.ritsumei.ac.jp/e-ug/?id=8", ["global studies", "international relations", "policy science", "information science", "engineering"], "Ritsumeikan publishes information about English-medium undergraduate degree programmes, including global studies, international relations, policy science and information systems. Check each programme's application guide."),
        ("Ritsumeikan Asia Pacific University", "Japan", "Beppu", "https://admissions.apu.ac.jp/?lang=english", ["international management", "sustainability", "international relations", "culture", "business"], "APU offers international undergraduate admissions with degree pathways in English and Japanese. Consult the current application handbook for eligibility, language, scholarship and intake details."),
        ("KAIST", "South Korea", "Daejeon", "https://admission.kaist.ac.kr/intl-undergraduate", ["science", "engineering", "computer science", "business and technology", "innovation"], "KAIST publishes an international undergraduate admissions guide for each intake. Eligibility, citizenship rules, academic requirements and application rounds must be checked in the current guide."),
        ("Seoul National University", "South Korea", "Seoul", "https://en.snu.ac.kr/admission/undergraduate/application", ["humanities", "social sciences", "business", "engineering", "science", "agriculture"], "Seoul National University offers international undergraduate admissions for designated spring and fall intakes. Review the current application guide and document requirements."),
        ("The University of Melbourne", "Australia", "Melbourne", "https://study.unimelb.edu.au/how-to-apply/undergraduate-study/international-applications/applications", ["business", "economics", "science", "engineering", "arts", "design", "agriculture"], "The University of Melbourne explains undergraduate application routes for international students. The correct pathway and deadlines depend on the qualification, intake and course."),
        ("The Australian National University", "Australia", "Canberra", "https://study.anu.edu.au/apply/international-applications", ["international relations", "politics", "economics", "business", "science", "engineering", "environment"], "ANU provides international undergraduate application steps, entry requirements and key dates. Programme-specific prerequisites and application rounds may differ."),
        ("University of Toronto", "Canada", "Toronto", "https://future.utoronto.ca/international-students", ["business", "economics", "engineering", "computer science", "humanities", "life sciences"], "The University of Toronto welcomes international undergraduate applicants across a wide range of programmes. Requirements and application steps vary by curriculum and programme; international scholarships have separate criteria."),
        ("The University of British Columbia", "Canada", "Vancouver", "https://you.ubc.ca/international", ["business", "economics", "engineering", "science", "arts", "sustainability", "forestry"], "UBC publishes international undergraduate admission requirements, English-language standards and international student awards. Requirements vary by degree and campus."),
        ("The University of Hong Kong", "Hong Kong", "Hong Kong", "https://www.admissions.hku.hk/apply/international-qualifications", ["business", "economics", "engineering", "science", "law", "humanities", "social sciences"], "HKU provides an international and non-JUPAS admissions route for applicants with international and other non-local qualifications. Programme-specific entry and language requirements apply."),
        ("The Hong Kong University of Science and Technology", "Hong Kong", "Hong Kong", "https://join.hkust.edu.hk/admissions/international-qualifications", ["business", "economics", "engineering", "science", "technology", "data science"], "HKUST accepts applications from students with international qualifications through its online system. General, school-specific and English-language requirements apply; the 2027 application cycle has its own priority and final dates."),
        ("University of Cambridge", "United Kingdom", "Cambridge", "https://www.undergraduate.study.cam.ac.uk/international-students/international-applications", ["economics", "engineering", "science", "humanities", "law", "politics", "mathematics"], "Cambridge welcomes suitably qualified international undergraduate applicants. Applications are submitted through UCAS and academic requirements are highly course-specific; admissions assessments and interviews may apply."),
        ("The University of Edinburgh", "United Kingdom", "Edinburgh", "https://www.ed.ac.uk/studying/international/applying/undergraduate", ["business", "economics", "engineering", "science", "humanities", "social sciences", "sustainability"], "Edinburgh's international undergraduate admissions information explains UCAS applications, international entry requirements and English-language criteria. Requirements vary by programme and qualification."),
        ("The University of Warwick", "United Kingdom", "Coventry", "https://warwick.ac.uk/study/undergraduate/courses/ug-international-qualifications/", ["business", "economics", "management", "engineering", "science", "politics", "mathematics"], "Warwick publishes country-specific undergraduate qualification guidance, including information for applicants from Senegal. Some qualifications may require an approved foundation route or additional qualifications; check the official country guidance."),
        ("Arizona State University", "United States", "Tempe", "https://admission.asu.edu/apply/international/first-year", ["business", "engineering", "sustainability", "science", "technology", "design", "innovation"], "ASU provides first-year admission information for international applicants, including secondary-school, competency and English-language requirements. Some programmes have higher requirements; deadlines depend on the intake."),
        ("The University of Arizona", "United States", "Tucson", "https://www.arizona.edu/admissions/undergraduate/international", ["business", "economics", "engineering", "science", "environment", "agriculture", "public policy"], "The University of Arizona provides an international undergraduate application route for first-time and transfer applicants. Entry requirements and application steps depend on academic background and programme."),
        ("Washington State University", "United States", "Pullman", "https://ip.wsu.edu/future-students/how-to-apply-undergraduate/", ["business", "engineering", "agriculture", "environment", "science", "communication", "economics"], "Washington State University explains international undergraduate application steps, required academic records and English-language evidence. Applications are accepted on a rolling basis with priority dates by intake."),
        ("University of Cape Town", "South Africa", "Cape Town", "https://undergrad.uct.ac.za/students/applications-apply-undergraduate-qualifications/application-procedure", ["business", "economics", "engineering", "science", "humanities", "sustainability", "environment"], "UCT publishes undergraduate application procedures and qualification requirements. Its 2027 application deadline was 31 July 2026 and has passed; check the official site for the next intake's opening and closing dates."),
        ("University of Ghana", "Ghana", "Accra", "https://admissions.ug.edu.gh/international/requirements", ["business", "economics", "computer science", "agriculture", "engineering", "humanities", "social sciences"], "The University of Ghana provides qualification-specific entry requirements for international undergraduate applicants, including international and non-Ghanaian qualifications. Programme prerequisites and application windows vary."),
        ("University of Nairobi", "Kenya", "Nairobi", "https://www.uonbi.ac.ke/content/how-apply", ["business", "commerce", "science", "engineering", "agriculture", "environment", "public policy"], "The University of Nairobi explains its online self-sponsored application process, programme requirements and intake information. International applicants should check the current portal for course-specific dates and fees."),
        ("University of Namibia", "Namibia", "Windhoek", "https://www.unam.edu.na/international-students/", ["business", "economics", "science", "engineering", "agriculture", "environment", "humanities"], "The University of Namibia welcomes international students for undergraduate and postgraduate degree programmes. Entry depends on minimum university and faculty requirements, recognised secondary qualifications and English proficiency.");
    ]
    aliases = {
        "National University of Singapore": "NUS",
        "Nanyang Technological University": "NTU Singapore",
        "Singapore Management University": "SMU",
        "Singapore University of Technology and Design": "SUTD",
        "Peking University": "PKU",
        "Zhejiang University": "ZJU",
        "The Chinese University of Hong Kong, Shenzhen": "CUHK-Shenzhen CUHKSZ",
        "Ritsumeikan Asia Pacific University": "APU",
        "Korea Advanced Institute of Science and Technology": "KAIST",
        "Seoul National University": "SNU",
        "The Australian National University": "ANU",
        "University of Toronto": "U of T",
        "The University of British Columbia": "UBC",
        "The University of Hong Kong": "HKU",
        "The Hong Kong University of Science and Technology": "HKUST",
        "University of Cambridge": "Cambridge",
        "The University of Edinburgh": "Edinburgh",
        "The University of Warwick": "Warwick",
        "Arizona State University": "ASU",
        "The University of Arizona": "UArizona",
        "Washington State University": "WSU",
        "University of Cape Town": "UCT",
        "University of Ghana": "UG",
        "University of Nairobi": "UoN",
        "University of Namibia": "UNAM",
    }
    for name, country, city, url, fields, detail in rows:
        title = f"International undergraduate admissions — {name}"
        Opportunity.objects.update_or_create(
            title=title,
            organization=name,
            defaults={
                "category": "university",
                "country": country,
                "city": city,
                "delivery_mode": "in_person",
                "summary": f"University directory listing for international undergraduate applicants. Common name / acronym: {aliases.get(name, name)}. {detail} Programme availability, teaching language, tuition, scholarships and deadlines can change; check the official admissions page before applying.",
                "description": detail + " This is a directory entry, not a single degree offer or scholarship. It does not imply an institutional partnership or endorsement of CampusFlow.",
                "official_url": url,
                "application_url": url,
                "source_name": f"{name} — official admissions information",
                "source_url": url,
                "eligible_countries": [],
                "education_levels": ["high_school"],
                "fields_of_study": fields,
                "academic_requirements": "Requirements depend on the applicant's secondary-school qualification, programme, subject prerequisites and language of instruction. Consult the official admissions page for the current cycle.",
                "languages": [],
                "funding": "unknown",
                "deadline": date(2026, 7, 31) if name == "University of Cape Town" else None,
                "status": "published",
                "verification_status": "public_source",
                "verification_notes": "Official university admissions page checked on 19 December 2026. This is a general directory record; programme-specific requirements, fees, language, scholarships and deadlines must be confirmed on the linked official page. No institutional partnership or endorsement is implied.",
                "verified_at": timezone.now(),
            },
        )


class Migration(migrations.Migration):
    dependencies = [("journey", "0025_taiwanicdf_2027_graduate_scholarship")]
    operations = [migrations.RunPython(seed_global_university_directory, migrations.RunPython.noop)]
