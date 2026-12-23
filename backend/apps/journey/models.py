from django.conf import settings
from django.db import models

class StudentProfile(models.Model):
    LEVELS = [("high_school","High school"),("undergraduate","Undergraduate"),("graduate","Graduate"),("other","Other")]
    owner = models.OneToOneField(settings.AUTH_USER_MODEL,on_delete=models.CASCADE,related_name="student_profile")
    display_name = models.CharField(max_length=120,blank=True)
    school_name = models.CharField(max_length=180,blank=True)
    contact_email = models.EmailField(blank=True)
    phone = models.CharField(max_length=40,blank=True)
    portfolio_url = models.URLField(max_length=500,blank=True)
    country_of_residence = models.CharField(max_length=100,blank=True)
    nationality = models.CharField(max_length=100,blank=True)
    education_level = models.CharField(max_length=24,choices=LEVELS,blank=True)
    qualification_name = models.CharField(max_length=120,blank=True)
    overall_grade = models.DecimalField(max_digits=6,decimal_places=2,null=True,blank=True)
    grade_scale = models.DecimalField(max_digits=6,decimal_places=2,null=True,blank=True)
    age = models.PositiveSmallIntegerField(null=True,blank=True)
    graduation_year = models.PositiveSmallIntegerField(null=True,blank=True)
    fields_of_interest = models.JSONField(default=list,blank=True)
    preferred_countries = models.JSONField(default=list,blank=True)
    languages = models.JSONField(default=list,blank=True)
    skills = models.JSONField(default=list,blank=True)
    experiences = models.JSONField(default=list,blank=True)
    achievements = models.JSONField(default=list,blank=True)
    academic_results = models.JSONField(default=list,blank=True)
    test_scores = models.JSONField(default=list,blank=True)
    preferred_study_language = models.CharField(max_length=60,blank=True)
    annual_budget = models.DecimalField(max_digits=12,decimal_places=2,null=True,blank=True)
    currency = models.CharField(max_length=8,default="USD")
    funding_needed = models.BooleanField(default=False)
    preferred_start_year = models.PositiveSmallIntegerField(null=True,blank=True)
    updated_at = models.DateTimeField(auto_now=True)

class Opportunity(models.Model):
    CATEGORIES = [("university","University"),("internship","Internship"),("scholarship","Scholarship"),("summer_program","Summer program"),("competition","Competition"),("volunteer","Volunteer opportunity")]
    STATUSES = [("draft","Draft"),("published","Published"),("archived","Archived")]
    VERIFICATION_STATUSES = [("unverified","Not verified"),("public_source","Checked against public official source"),("institution_confirmed","Confirmed by institution"),("partner_confirmed","Confirmed through institutional partnership")]
    category = models.CharField(max_length=24,choices=CATEGORIES)
    title = models.CharField(max_length=220)
    organization = models.CharField(max_length=180)
    country = models.CharField(max_length=100,blank=True)
    city = models.CharField(max_length=120,blank=True)
    delivery_mode = models.CharField(max_length=16,choices=[("in_person","In person"),("online","Online / remote"),("hybrid","Hybrid"),("unknown","Not specified")],default="unknown")
    duration_months = models.PositiveSmallIntegerField(null=True,blank=True)
    duration_min_months = models.PositiveSmallIntegerField(null=True,blank=True)
    duration_max_months = models.PositiveSmallIntegerField(null=True,blank=True)
    program_year = models.PositiveSmallIntegerField(null=True,blank=True)
    award_basis = models.CharField(max_length=20,choices=[("need_based","Need-based"),("merit_based","Merit-based"),("need_and_merit","Need and merit"),("automatic","Automatic consideration"),("other","Other"),("unknown","Not specified")],default="unknown")
    compensation_type = models.CharField(max_length=20,choices=[("paid","Paid role"),("stipend","Stipend"),("expenses_covered","Expenses covered / reimbursed"),("tuition_waiver","Tuition fee waiver / discount"),("unpaid","Unpaid"),("unknown","Not specified")],default="unknown")
    compensation_details = models.TextField(blank=True)
    summary = models.TextField(max_length=3000)
    description = models.TextField(blank=True)
    official_url = models.URLField(max_length=1000)
    application_url = models.URLField(max_length=1000,blank=True)
    source_name = models.CharField(max_length=180,blank=True)
    source_url = models.URLField(max_length=1000,blank=True)
    eligible_countries = models.JSONField(default=list,blank=True)
    education_levels = models.JSONField(default=list,blank=True)
    fields_of_study = models.JSONField(default=list,blank=True)
    academic_requirements = models.TextField(blank=True)
    minimum_grade = models.DecimalField(max_digits=6,decimal_places=2,null=True,blank=True)
    minimum_grade_scale = models.DecimalField(max_digits=6,decimal_places=2,null=True,blank=True)
    accepted_qualifications = models.JSONField(default=list,blank=True)
    languages = models.JSONField(default=list,blank=True)
    min_age = models.PositiveSmallIntegerField(null=True,blank=True)
    max_age = models.PositiveSmallIntegerField(null=True,blank=True)
    funding = models.CharField(max_length=20,choices=[("full","Fully funded"),("partial","Partially funded"),("none","Not funded"),("unknown","Not specified")],default="unknown")
    cost_amount = models.DecimalField(max_digits=12,decimal_places=2,null=True,blank=True)
    cost_currency = models.CharField(max_length=8,blank=True)
    deadline = models.DateField(null=True,blank=True)
    start_date = models.DateField(null=True,blank=True)
    end_date = models.DateField(null=True,blank=True)
    status = models.CharField(max_length=12,choices=STATUSES,default="draft")
    verification_status = models.CharField(max_length=24,choices=VERIFICATION_STATUSES,default="unverified")
    verification_notes = models.TextField(blank=True)
    verified_at = models.DateTimeField(null=True,blank=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL,on_delete=models.SET_NULL,null=True,blank=True,related_name="curated_opportunities")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    class Meta:
        ordering = ["deadline","title"]
        indexes = [models.Index(fields=["category","status"],name="journey_opp_cat_status"),models.Index(fields=["deadline"],name="journey_opp_deadline")]

class SavedOpportunity(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL,on_delete=models.CASCADE,related_name="saved_opportunities")
    opportunity = models.ForeignKey(Opportunity,on_delete=models.CASCADE,related_name="saved_by")
    note = models.CharField(max_length=1000,blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    class Meta:
        constraints = [models.UniqueConstraint(fields=["user","opportunity"],name="unique_saved_opportunity")]
        ordering = ["-created_at"]

class Application(models.Model):
    STATUSES = [(v,v.replace("_"," ").title()) for v in ["saved","preparing","submitted","interview","accepted","rejected","withdrawn"]]
    user = models.ForeignKey(settings.AUTH_USER_MODEL,on_delete=models.CASCADE,related_name="journey_applications")
    opportunity = models.ForeignKey(Opportunity,on_delete=models.PROTECT,related_name="applications")
    status = models.CharField(max_length=16,choices=STATUSES,default="saved")
    personal_deadline = models.DateField(null=True,blank=True)
    notes = models.TextField(max_length=5000,blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    class Meta:
        constraints = [models.UniqueConstraint(fields=["user","opportunity"],name="unique_user_opportunity_application")]
        ordering = ["personal_deadline","-updated_at"]

class StudentDocument(models.Model):
    KINDS = [("cv","CV"),("personal_statement","Personal statement"),("essay","Application essay")]
    user = models.ForeignKey(settings.AUTH_USER_MODEL,on_delete=models.CASCADE,related_name="journey_documents")
    application = models.ForeignKey(Application,on_delete=models.SET_NULL,null=True,blank=True,related_name="documents")
    kind = models.CharField(max_length=24,choices=KINDS)
    title = models.CharField(max_length=180)
    content = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    class Meta:
        ordering = ["-updated_at"]
