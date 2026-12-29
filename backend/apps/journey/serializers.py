from datetime import timedelta
from django.utils import timezone
from rest_framework import serializers
from .models import Application,Opportunity,SavedOpportunity,StudentDocument,StudentProfile

class StudentProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model=StudentProfile
        exclude=["owner"]
        read_only_fields=["updated_at"]
    def validate_age(self,value):
        if value is not None and not 13 <= value <= 100: raise serializers.ValidationError("Enter an age between 13 and 100.")
        return value
    def validate(self,attrs):
        limits={
            "fields_of_interest":200,
            "preferred_countries":120,
            "languages":200,
            "skills":300,
            "experiences":2000,
            "achievements":2000,
            "academic_results":1000,
            "test_scores":1000,
        }
        total_list_chars=0
        for field,max_length in limits.items():
            value=attrs.get(field,getattr(self.instance,field,[]) if self.instance else [])
            if field in attrs:
                if not isinstance(value,list) or len(value)>50:
                    raise serializers.ValidationError({field:"Provide a list of up to 50 items."})
                for index,item in enumerate(value):
                    if not isinstance(item,str):
                        raise serializers.ValidationError({field:f"Item {index+1} must be text."})
                    if len(item)>max_length:
                        raise serializers.ValidationError({field:f"Each item must be {max_length} characters or fewer."})
            if isinstance(value,list):
                total_list_chars+=sum(len(item) for item in value if isinstance(item,str))
        if any(field in attrs for field in limits) and total_list_chars>50000:
            raise serializers.ValidationError("The combined text in your profile lists must not exceed 50,000 characters.")
        overall=attrs.get("overall_grade",getattr(self.instance,"overall_grade",None) if self.instance else None)
        scale=attrs.get("grade_scale",getattr(self.instance,"grade_scale",None) if self.instance else None)
        budget=attrs.get("annual_budget",getattr(self.instance,"annual_budget",None) if self.instance else None)
        if overall is not None and overall<0:
            raise serializers.ValidationError({"overall_grade":"The overall grade cannot be negative."})
        if scale is not None and scale<=0:
            raise serializers.ValidationError({"grade_scale":"The grading scale must be greater than zero."})
        if overall is not None and scale is not None and overall>scale:
            raise serializers.ValidationError({"overall_grade":"The overall grade cannot exceed its grading scale."})
        if budget is not None and budget<0:
            raise serializers.ValidationError({"annual_budget":"The annual budget cannot be negative."})
        return attrs

class OpportunitySerializer(serializers.ModelSerializer):
    is_verified=serializers.SerializerMethodField()
    verification_label=serializers.SerializerMethodField()
    is_institution_confirmed=serializers.SerializerMethodField()
    class Meta:
        model=Opportunity
        exclude=["verification_notes"]
        read_only_fields=["created_by","created_at","updated_at","verified_at"]
    def get_is_verified(self,obj): return bool(obj.verified_at and obj.verification_status != "unverified" and obj.verified_at >= timezone.now()-timedelta(days=30))
    def get_verification_label(self,obj):
        label=dict(Opportunity.VERIFICATION_STATUSES).get(obj.verification_status, "Not verified")
        if obj.verification_status != "unverified" and not obj.verified_at:
            return label+" — verification date missing; review required"
        if obj.verified_at and obj.verification_status != "unverified" and obj.verified_at < timezone.now()-timedelta(days=30):
            return label+" — review due (last checked "+obj.verified_at.date().isoformat()+")"
        return label
    def get_is_institution_confirmed(self,obj):
        return obj.verification_status in {"institution_confirmed", "partner_confirmed"}


class OpportunityCurationSerializer(serializers.ModelSerializer):
    verification_rechecked=serializers.BooleanField(write_only=True,required=False,default=False)

    class Meta:
        model=Opportunity
        fields="__all__"
        read_only_fields=["id","created_by","created_at","updated_at","verified_at"]

    def validate(self,attrs):
        self.verification_rechecked=attrs.pop("verification_rechecked",False)
        publication=attrs.get("status",getattr(self.instance,"status","draft"))
        status=attrs.get("verification_status",getattr(self.instance,"verification_status","unverified"))
        source_url=attrs.get("source_url",getattr(self.instance,"source_url",""))
        source_name=attrs.get("source_name",getattr(self.instance,"source_name",""))
        notes=attrs.get("verification_notes",getattr(self.instance,"verification_notes",""))
        min_duration=attrs.get("duration_min_months",getattr(self.instance,"duration_min_months",None))
        max_duration=attrs.get("duration_max_months",getattr(self.instance,"duration_max_months",None))
        fixed_duration=attrs.get("duration_months",getattr(self.instance,"duration_months",None))
        if bool(min_duration)!=bool(max_duration):
            raise serializers.ValidationError({"duration_min_months":"Provide both minimum and maximum duration values."})
        if fixed_duration and min_duration:
            raise serializers.ValidationError({"duration_months":"Use either a fixed duration or a duration range, not both."})
        if min_duration and max_duration and min_duration>max_duration:
            raise serializers.ValidationError({"duration_max_months":"Maximum duration must be at least the minimum duration."})
        official_url=attrs.get("official_url",getattr(self.instance,"official_url",""))
        if publication=="published" and not official_url:
            raise serializers.ValidationError({"official_url":"A published opportunity must link to its official information page."})
        if publication=="published" and status=="unverified":
            raise serializers.ValidationError({"verification_status":"Check the official source before publishing this opportunity."})
        if publication=="published" and self.instance and (not self.instance.verified_at or self.instance.verified_at < timezone.now()-timedelta(days=30)) and not self.verification_rechecked:
            raise serializers.ValidationError({"verification_rechecked":"This source check is older than 30 days. Recheck the official source before publishing."})
        if status=="public_source" and (not source_url or not source_name):
            raise serializers.ValidationError("Public-source verification requires a named source and source URL.")
        if status in {"institution_confirmed","partner_confirmed"} and len(notes.strip())<20:
            raise serializers.ValidationError({"verification_notes":"Institution or partnership confirmation requires internal notes describing who confirmed it, when, and the evidence."})
        return attrs


class SavedOpportunitySerializer(serializers.ModelSerializer):
    opportunity_detail=OpportunitySerializer(source="opportunity",read_only=True)
    opportunity=serializers.PrimaryKeyRelatedField(queryset=Opportunity.objects.filter(status="published"))
    class Meta:
        model=SavedOpportunity
        fields=["id","opportunity","opportunity_detail","note","created_at"]
        read_only_fields=["id","created_at"]

class ApplicationSerializer(serializers.ModelSerializer):
    opportunity_detail=OpportunitySerializer(source="opportunity",read_only=True)
    opportunity=serializers.PrimaryKeyRelatedField(queryset=Opportunity.objects.filter(status="published"))
    class Meta:
        model=Application
        fields=["id","opportunity","opportunity_detail","status","personal_deadline","notes","created_at","updated_at"]
        read_only_fields=["id","created_at","updated_at"]

class StudentDocumentSerializer(serializers.ModelSerializer):
    content=serializers.CharField(allow_blank=True,required=False,max_length=100000)
    class Meta:
        model=StudentDocument
        fields=["id","application","kind","title","content","created_at","updated_at"]
        read_only_fields=["id","created_at","updated_at"]
    def validate_application(self,value):
        if value and value.user_id!=self.context["request"].user.id: raise serializers.ValidationError("This application does not belong to you.")
        return value
