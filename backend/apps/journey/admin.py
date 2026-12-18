from django.contrib import admin
from .models import Application,Opportunity,SavedOpportunity,StudentDocument,StudentProfile
@admin.register(Opportunity)
class OpportunityAdmin(admin.ModelAdmin):
    list_display=["title","category","organization","country","status","deadline","verified_at"]
    list_filter=["category","status","funding","country"]
    search_fields=["title","organization","summary"]
    actions=["publish_selected"]
    @admin.action(description="Publish selected opportunities")
    def publish_selected(self,request,queryset): queryset.update(status="published")
admin.site.register(StudentProfile)
admin.site.register(SavedOpportunity)
admin.site.register(Application)
admin.site.register(StudentDocument)
