from django.db import migrations


def correct_cern_sources(apps, schema_editor):
    Opportunity = apps.get_model("journey", "Opportunity")
    Opportunity.objects.filter(title="CERN Summer Student Programme 2027").update(
        official_url="https://careers.cern/jobs/cern-summer-student-programme-2026-member-and-non-member-state/",
        application_url="https://careers.cern/jobs/cern-summer-student-programme-2026-member-and-non-member-state/",
        source_url="https://careers.cern/jobs/cern-summer-student-programme-2026-member-and-non-member-state/",
    )
    Opportunity.objects.filter(title="CERN openlab Summer Student Programme 2027").update(
        official_url="https://careers.cern/jobs/cern-openlab-summer-student-programme-2027",
        application_url="https://careers.cern/jobs/cern-openlab-summer-student-programme-2027",
        source_url="https://careers.cern/jobs/cern-openlab-summer-student-programme-2027",
        academic_requirements="Currently pursuing a degree in IT, Computer Science or a related field; good English and the ability to work collaboratively. Required documents include CV, official transcript, academic reference letter and enrolment certificate. Check the official 2027 listing for any project-specific requirements.",
        verification_notes="Checked against CERN openlab's official 2027 careers listing. It states a 21 January 2027 deadline, 21 June ideal start, two-month contract, 94 CHF/day, travel support depending on circumstances, health insurance and accommodation assistance. The profile requires current study in IT, Computer Science or a related field. Public-source verification only; no institutional partnership or endorsement.",
    )


class Migration(migrations.Migration):
    dependencies = [("journey", "0020_add_kaist_2027_records")]
    operations = [migrations.RunPython(correct_cern_sources, migrations.RunPython.noop)]
