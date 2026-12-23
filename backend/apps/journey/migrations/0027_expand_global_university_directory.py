from django.db import migrations
from django.utils import timezone


def seed_expanded_global_university_directory(apps, schema_editor):
    Opportunity = apps.get_model("journey", "Opportunity")
    rows = [
        ("Harvard University", "United States", "Cambridge", "https://college.harvard.edu/admissions", ["business", "economics", "government", "computer science", "engineering", "social sciences"], False),
        ("Yale University", "United States", "New Haven", "https://admissions.yale.edu/international", ["liberal arts", "economics", "political science", "computer science", "environment", "engineering"], True),
        ("Stanford University", "United States", "Stanford", "https://admission.stanford.edu/apply/international/", ["business", "engineering", "computer science", "climate", "design", "social sciences"], True),
        ("Massachusetts Institute of Technology", "United States", "Cambridge", "https://mitadmissions.org/apply/firstyear/international/", ["engineering", "computer science", "science", "economics", "architecture", "innovation"], False),
        ("Duke University", "United States", "Durham", "https://admissions.duke.edu/apply/", ["public policy", "economics", "engineering", "computer science", "environment", "global health"], False),
        ("Princeton University", "United States", "Princeton", "https://admission.princeton.edu/apply/international-students", ["public policy", "economics", "engineering", "computer science", "humanities", "science"], False),
        ("Purdue University", "United States", "West Lafayette", "https://admission.purdue.edu/become-student/international/", ["engineering", "technology", "business", "agriculture", "computer science", "science"], False),
        ("Brown University", "United States", "Providence", "https://admission.brown.edu/international", ["liberal arts", "economics", "entrepreneurship", "computer science", "public policy"], False),
        ("Columbia University", "United States", "New York", "https://undergrad.admissions.columbia.edu/apply/international", ["economics", "political science", "engineering", "computer science", "sustainability"], False),
        ("Cornell University", "United States", "Ithaca", "https://admissions.cornell.edu/how-to-apply/international-applicants", ["business", "engineering", "agriculture", "environment", "computer science", "public policy"], False),
        ("University of Oxford", "United Kingdom", "Oxford", "https://www.ox.ac.uk/admissions/undergraduate", ["politics", "economics", "management", "engineering", "computer science", "humanities"], False),
        ("Imperial College London", "United Kingdom", "London", "https://www.imperial.ac.uk/study/apply/undergraduate/", ["engineering", "science", "computing", "business", "climate", "medicine"], False),
        ("University College London", "United Kingdom", "London", "https://www.ucl.ac.uk/prospective-students/undergraduate", ["economics", "management", "engineering", "architecture", "computer science", "social sciences"], False),
        ("London School of Economics and Political Science", "United Kingdom", "London", "https://www.lse.ac.uk/study-at-lse/Undergraduate", ["economics", "management", "international relations", "politics", "law", "social policy"], False),
        ("University of Manchester", "United Kingdom", "Manchester", "https://www.manchester.ac.uk/study/undergraduate/", ["business", "engineering", "computer science", "environment", "economics", "social sciences"], False),
        ("University of Bristol", "United Kingdom", "Bristol", "https://www.bristol.ac.uk/study/undergraduate/", ["business", "engineering", "computer science", "economics", "environment", "law"], False),
        ("King's College London", "United Kingdom", "London", "https://www.kcl.ac.uk/study/undergraduate", ["international relations", "business", "law", "economics", "politics", "computer science"], False),
        ("McGill University", "Canada", "Montreal", "https://www.mcgill.ca/undergraduate-admissions/", ["management", "economics", "engineering", "computer science", "environment", "arts"], False),
        ("University of Ottawa", "Canada", "Ottawa", "https://www.uottawa.ca/study/undergraduate-studies/international-applicants", ["business", "economics", "engineering", "computer science", "public policy", "social sciences"], True),
        ("University of Waterloo", "Canada", "Waterloo", "https://uwaterloo.ca/future-students/", ["engineering", "computer science", "business", "mathematics", "environment", "innovation"], False),
        ("York University", "Canada", "Toronto", "https://futurestudents.yorku.ca/requirements/hs-international-countries", ["business", "economics", "international relations", "law", "engineering", "environment"], False),
        ("ETH Zurich", "Switzerland", "Zurich", "https://ethz.ch/en/studies/bachelor.html", ["engineering", "computer science", "architecture", "science", "environment", "energy"], False),
        ("EPFL", "Switzerland", "Lausanne", "https://www.epfl.ch/education/bachelor/", ["engineering", "computer science", "architecture", "life sciences", "environment", "energy"], False),
        ("University of Amsterdam", "Netherlands", "Amsterdam", "https://www.uva.nl/en/education/bachelors/bachelors.html", ["economics", "business", "political science", "communication", "computer science", "social sciences"], False),
        ("Delft University of Technology", "Netherlands", "Delft", "https://www.tudelft.nl/en/education/programmes/bachelors", ["engineering", "architecture", "computer science", "design", "energy", "water"], False),
        ("Uppsala University", "Sweden", "Uppsala", "https://www.uu.se/en/study/bachelors-studies/application/application-guide.html", ["science", "business", "economics", "sustainability", "engineering", "social sciences"], True),
        ("Aalto University", "Finland", "Espoo", "https://www.aalto.fi/en/study-at-aalto", ["business", "design", "technology", "engineering", "economics", "innovation"], False),
        ("University of Bologna", "Italy", "Bologna", "https://www.unibo.it/en/study/first-and-single-cycle-degree", ["business", "economics", "international relations", "engineering", "law", "humanities"], False),
        ("Politecnico di Milano", "Italy", "Milan", "https://www.polimi.it/en/prospective-students", ["engineering", "architecture", "design", "computer science", "urban planning"], False),
        ("University of Vienna", "Austria", "Vienna", "https://studieren.univie.ac.at/en/", ["business", "economics", "political science", "law", "social sciences", "humanities"], False),
        ("University of Warsaw", "Poland", "Warsaw", "https://rekrutacja.uw.edu.pl/en/", ["economics", "international relations", "political science", "computer science", "law"], False),
        ("Charles University", "Czechia", "Prague", "https://cuni.cz/UKEN-1.html", ["economics", "social sciences", "computer science", "humanities", "science"], False),
        ("The University of Tokyo", "Japan", "Tokyo", "https://www.u-tokyo.ac.jp/en/prospective-students/", ["engineering", "economics", "science", "law", "public policy", "agriculture"], False),
        ("Kyoto University", "Japan", "Kyoto", "https://www.kyoto-u.ac.jp/en/education-campus/education-and-admissions", ["science", "engineering", "economics", "agriculture", "environment", "humanities"], False),
        ("Osaka University", "Japan", "Osaka", "https://www.osaka-u.ac.jp/en/admissions", ["engineering", "science", "economics", "humanities", "computer science"], False),
        ("Fudan University", "China", "Shanghai", "https://iso.fudan.edu.cn/isoenglish/main.htm", ["business", "economics", "international relations", "journalism", "science", "computer science"], False),
        ("Shanghai Jiao Tong University", "China", "Shanghai", "https://en.sjtu.edu.cn/admissions", ["engineering", "business", "computer science", "economics", "medicine", "science"], False),
        ("Tongji University", "China", "Shanghai", "https://study.tongji.edu.cn/", ["architecture", "engineering", "design", "urban planning", "environment", "business"], False),
        ("Wuhan University", "China", "Wuhan", "https://admission.whu.edu.cn/", ["economics", "law", "engineering", "computer science", "water resources", "environment"], False),
        ("Yonsei University", "South Korea", "Seoul", "https://oia.yonsei.ac.kr/", ["business", "economics", "international studies", "engineering", "computer science", "social sciences"], False),
        ("Korea University", "South Korea", "Seoul", "https://oia.korea.ac.kr/", ["business", "economics", "political science", "engineering", "computer science", "media"], False),
        ("POSTECH", "South Korea", "Pohang", "https://www.postech.ac.kr/eng/", ["engineering", "science", "computer science", "energy", "materials science"], False),
        ("University of Malaya", "Malaysia", "Kuala Lumpur", "https://study.um.edu.my/", ["business", "economics", "engineering", "computer science", "law", "social sciences"], False),
        ("Sunway University", "Malaysia", "Subang Jaya", "https://sunwayuniversity.edu.my/admissions", ["business", "economics", "computer science", "communication", "sustainability"], False),
        ("Chulalongkorn University", "Thailand", "Bangkok", "https://www.chula.ac.th/en/", ["business", "economics", "engineering", "international relations", "communication"], False),
        ("Mahidol University", "Thailand", "Nakhon Pathom", "https://muic.mahidol.ac.th/eng/", ["business", "science", "engineering", "international studies", "environment"], False),
        ("University of Indonesia", "Indonesia", "Depok", "https://www.ui.ac.id/", ["economics", "business", "engineering", "computer science", "social sciences", "public policy"], False),
        ("Universitas Gadjah Mada", "Indonesia", "Yogyakarta", "https://ugm.ac.id/en/", ["economics", "business", "engineering", "agriculture", "environment", "social sciences"], False),
        ("Vietnam National University, Hanoi", "Vietnam", "Hanoi", "https://vnu.edu.vn/eng/", ["engineering", "business", "economics", "computer science", "environment", "social sciences"], False),
        ("Hanoi University of Science and Technology", "Vietnam", "Hanoi", "https://hust.edu.vn/en/", ["engineering", "computer science", "technology", "energy", "environment"], False),
        ("University of the Philippines", "Philippines", "Quezon City", "https://upcat.up.edu.ph/", ["business", "economics", "engineering", "social sciences", "agriculture", "environment"], False),
        ("Ateneo de Manila University", "Philippines", "Quezon City", "https://www.ateneo.edu/admissions", ["business", "economics", "international relations", "computer science", "humanities"], False),
        ("Ashesi University", "Ghana", "Berekuso", "https://ashesi.edu.gh/admissions/", ["business", "computer science", "engineering", "entrepreneurship", "leadership"], False),
        ("University of the Witwatersrand", "South Africa", "Johannesburg", "https://www.wits.ac.za/undergraduate/", ["business", "economics", "engineering", "computer science", "law", "social sciences"], False),
        ("Makerere University", "Uganda", "Kampala", "https://www.mak.ac.ug/", ["business", "economics", "engineering", "agriculture", "public health", "environment"], False),
        ("Addis Ababa University", "Ethiopia", "Addis Ababa", "https://www.aau.edu.et/", ["engineering", "business", "economics", "law", "social sciences", "environment"], False),
        ("University of Dar es Salaam", "Tanzania", "Dar es Salaam", "https://www.udsm.ac.tz/", ["business", "economics", "engineering", "law", "social sciences", "environment"], False),
        ("University of Mauritius", "Mauritius", "Réduit", "https://www.uom.ac.mu/", ["business", "economics", "engineering", "computer science", "environment"], False),
        ("The American University in Cairo", "Egypt", "New Cairo", "https://www.aucegypt.edu/admissions", ["business", "economics", "political science", "engineering", "computer science", "sustainability"], False),
        ("University of Lagos", "Nigeria", "Lagos", "https://admissions.unilag.edu.ng/", ["business", "economics", "engineering", "computer science", "law", "social sciences"], False),
        ("American University of Beirut", "Lebanon", "Beirut", "https://www.aub.edu.lb/admissions/Pages/default.aspx", ["business", "economics", "engineering", "computer science", "political science", "public health"], False),
        ("Qatar University", "Qatar", "Doha", "https://www.qu.edu.qa/en-us/students/admission", ["business", "economics", "engineering", "computer science", "law", "environment"], False),
        ("University of Jordan", "Jordan", "Amman", "https://www.ju.edu.jo/", ["business", "economics", "engineering", "computer science", "law", "social sciences"], False),
        ("Universidad Nacional Autónoma de México", "Mexico", "Mexico City", "https://www.unam.mx/", ["business", "economics", "engineering", "science", "social sciences", "humanities"], False),
        ("University of São Paulo", "Brazil", "São Paulo", "https://www5.usp.br/ensino/graduacao/", ["business", "economics", "engineering", "science", "agriculture", "public policy"], False),
        ("University of Buenos Aires", "Argentina", "Buenos Aires", "https://www.uba.ar/", ["economics", "business", "law", "engineering", "social sciences", "humanities"], False),
        ("University of Chile", "Chile", "Santiago", "https://uchile.cl/", ["business", "economics", "engineering", "science", "law", "social sciences"], False),
    ]

    for name, country, city, url, fields, verified in rows:
        title = f"International undergraduate admissions — {name}"
        verification = "public_source" if verified else "unverified"
        Opportunity.objects.update_or_create(
            title=title,
            organization=name,
            defaults={
                "category": "university",
                "country": country,
                "city": city,
                "delivery_mode": "in_person",
                "summary": f"University directory listing for international undergraduate applicants. Explore the institution and its subject areas, then confirm programme availability, teaching language, tuition, scholarships and deadlines on the official website.",
                "description": f"{name} is listed as an institution to explore. This is a directory entry, not a specific degree offer, scholarship or guarantee of admission. Entry requirements, programme availability, teaching language, costs and deadlines vary by programme and applicant qualification. Use the official link to check current information. CampusFlow has no institutional partnership or endorsement unless explicitly stated.",
                "official_url": url,
                "application_url": url,
                "source_name": f"{name} — official university website",
                "source_url": url,
                "eligible_countries": [],
                "education_levels": ["high_school"],
                "fields_of_study": fields,
                "academic_requirements": "Requirements depend on the applicant's secondary-school qualification, programme, subject prerequisites and language of instruction. Consult the official admissions information for the current cycle.",
                "languages": [],
                "funding": "unknown",
                "status": "published",
                "verification_status": verification,
                "verification_notes": (
                    "Official admissions information checked on 19 December 2026. This is a general directory record; programme-specific criteria and current deadlines must still be confirmed. No institutional partnership or endorsement is implied."
                    if verified else
                    "Directory entry added for discovery. The official institutional link is provided, but programme-specific eligibility, fees, language, scholarships and deadlines have not yet been independently checked. Treat this listing as unverified and confirm details directly with the institution."
                ),
                "verified_at": timezone.now() if verified else None,
            },
        )


class Migration(migrations.Migration):
    dependencies = [("journey", "0026_global_university_directory")]
    operations = [migrations.RunPython(seed_expanded_global_university_directory, migrations.RunPython.noop)]
