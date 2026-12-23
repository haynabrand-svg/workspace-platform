from django.db import migrations


def populate_locations(apps, schema_editor):
    Opportunity = apps.get_model("journey", "Opportunity")
    records = [
        ("Bachelor of Business (BBus) with Honours", "Singapore", "Singapore", "in_person"),
        ("UCL Global Undergraduate Scholarship", "United Kingdom", "London", "in_person"),
        ("Undergraduate Africa Scholarship", "United Kingdom", "Stirling", "in_person"),
        ("AIMI Summer Research Internship 2027", "United States", "", "online"),
        ("UN Volunteers — Online Volunteering Assignments", "Worldwide", "", "online"),
        ("Harvard Summer School — High School Programs 2027", "United States", "Cambridge", "unknown"),
        ("Vice-Chancellor's Africa Undergraduate Scholarship (September 2027)", "United Kingdom", "Dundee", "in_person"),
    ]
    for title, country, city, mode in records:
        Opportunity.objects.filter(title=title).update(country=country, city=city, delivery_mode=mode)


class Migration(migrations.Migration):
    dependencies = [("journey", "0006_opportunity_search_filters")]
    operations = [migrations.RunPython(populate_locations, migrations.RunPython.noop)]
