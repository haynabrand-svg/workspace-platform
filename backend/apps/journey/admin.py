from django.contrib import admin
from .models import Application,Opportunity,SavedOpportunity,StudentDocument,StudentProfile
@admin.register(Opportunity)
class OpportunityAdmin(admin.ModelAdmin):
    list_display=["title","category","organization","country","city","delivery_mode","status","verification_status","verified_at"]
    list_filter=["category","status","verification_status","funding","award_basis","compensation_type","country","city","delivery_mode"]
    search_fields=["title","organization","summary","verification_notes"]
    fields=["category","title","organization","country","city","delivery_mode","duration_months","program_year","award_basis","compensation_type","compensation_details","summary","description","official_url","application_url","source_name","source_url","eligible_countries","education_levels","fields_of_study","academic_requirements","minimum_grade","minimum_grade_scale","accepted_qualifications","languages","min_age","max_age","funding","cost_amount","cost_currency","deadline","start_date","end_date","status","verification_status","verification_notes","verified_at","created_by"]
    actions=["publish_selected"]
    @admin.action(description="Publish selected opportunities")
    def publish_selected(self,request,queryset): queryset.update(status="published")
admin.site.register(StudentProfile)
admin.site.register(SavedOpportunity)
admin.site.register(Application)
admin.site.register(StudentDocument)
