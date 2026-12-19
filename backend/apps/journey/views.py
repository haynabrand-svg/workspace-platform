from io import BytesIO
import re
import unicodedata

from django.db.models import Q, CharField
from django.http import HttpResponse
from django.db.models.functions import Cast
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.permissions import IsAdminUser,IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet
from rest_framework.views import APIView
from .matching import match_opportunity
from .models import Application,Opportunity,SavedOpportunity,StudentDocument,StudentProfile
from .serializers import ApplicationSerializer,OpportunityCurationSerializer,OpportunitySerializer,SavedOpportunitySerializer,StudentDocumentSerializer,StudentProfileSerializer

class StudentProfileView(APIView):
    permission_classes=[IsAuthenticated]
    def get(self,request):
        obj,_=StudentProfile.objects.get_or_create(owner=request.user)
        return Response(StudentProfileSerializer(obj).data)
    def put(self,request): return self._save(request,False)
    def patch(self,request): return self._save(request,True)
    def _save(self,request,partial):
        obj,_=StudentProfile.objects.get_or_create(owner=request.user)
        s=StudentProfileSerializer(obj,data=request.data,partial=partial); s.is_valid(raise_exception=True); s.save()
        return Response(s.data)

class OpportunityViewSet(ModelViewSet):
    serializer_class=OpportunitySerializer
    permission_classes=[IsAuthenticated]
    http_method_names=["get","head","options"]
    def get_queryset(self):
        qs=Opportunity.objects.filter(status="published")
        cat=self.request.query_params.get("category")
        if cat in dict(Opportunity.CATEGORIES): qs=qs.filter(category=cat)
        q=self.request.query_params.get("q","").strip()
        if q: qs=qs.filter(Q(title__icontains=q)|Q(organization__icontains=q)|Q(summary__icontains=q)|Q(country__icontains=q)|Q(city__icontains=q))
        country=self.request.query_params.get("country","").strip()
        if country: qs=qs.filter(country__icontains=country)
        city=self.request.query_params.get("city","").strip()
        if city: qs=qs.filter(city__icontains=city)
        field=self.request.query_params.get("field","").strip()
        if field:
            qs=qs.annotate(fields_text=Cast("fields_of_study",CharField())).filter(Q(fields_text__icontains=field)|Q(title__icontains=field)|Q(summary__icontains=field)|Q(academic_requirements__icontains=field))
        year=self.request.query_params.get("year","").strip()
        if year.isdigit() and 2000 <= int(year) <= 2100: qs=qs.filter(Q(program_year=int(year))|Q(start_date__year=int(year))|Q(deadline__year=int(year)))
        funding=self.request.query_params.get("funding","").strip()
        if funding in {"full","partial","none","unknown"}: qs=qs.filter(funding=funding)
        award_basis=self.request.query_params.get("award_basis","").strip()
        if award_basis in {"need_based","merit_based","need_and_merit","automatic","other","unknown"}: qs=qs.filter(award_basis=award_basis)
        delivery=self.request.query_params.get("delivery","").strip()
        if delivery in {"in_person","online","hybrid","unknown"}: qs=qs.filter(delivery_mode=delivery)
        compensation=self.request.query_params.get("compensation","").strip()
        if compensation in {"paid","stipend","expenses_covered","tuition_waiver","unpaid","unknown"}: qs=qs.filter(compensation_type=compensation)
        duration=self.request.query_params.get("duration_months","").strip()
        if duration.isdigit() and 1 <= int(duration) <= 120: qs=qs.filter(Q(duration_months=int(duration))|Q(duration_min_months__lte=int(duration),duration_max_months__gte=int(duration)))
        return qs
    def get_permissions(self): return [IsAdminUser()] if self.action in {"create","update","partial_update","destroy"} else [IsAuthenticated()]
    def perform_create(self,serializer): serializer.save(created_by=self.request.user)
    @action(detail=False,methods=["get"])
    def matches(self,request):
        profile,_=StudentProfile.objects.get_or_create(owner=request.user)
        results=[{"opportunity":OpportunitySerializer(o).data,"match":match_opportunity(profile,o)} for o in self.get_queryset()]
        order={"likely_eligible":0,"needs_review":1,"ineligible":2}
        results.sort(key=lambda x:(order[x["match"]["eligibility"]],-x["match"]["score"]))
        return Response({"matches":results,"profile_updated_at":profile.updated_at})

    @action(detail=False,methods=["get"])
    def locations(self,request):
        countries=Opportunity.objects.filter(status="published").exclude(country="").values_list("country",flat=True).distinct().order_by("country")
        cities=Opportunity.objects.filter(status="published").exclude(city="").values_list("city",flat=True).distinct().order_by("city")
        return Response({"countries":list(countries),"cities":list(cities)})


class OpportunityCurationViewSet(ModelViewSet):
    queryset=Opportunity.objects.all().order_by("-updated_at")
    serializer_class=OpportunityCurationSerializer
    permission_classes=[IsAdminUser]

    def perform_create(self,serializer):
        verification=serializer.validated_data.get("verification_status","unverified")
        serializer.save(created_by=self.request.user,verified_at=timezone.now() if verification!="unverified" else None)

    def perform_update(self,serializer):
        sensitive={"title","organization","country","city","summary","description","official_url","application_url","source_name","source_url","eligible_countries","education_levels","fields_of_study","academic_requirements","minimum_grade","minimum_grade_scale","accepted_qualifications","languages","min_age","max_age","funding","award_basis","compensation_type","compensation_details","deadline","start_date","end_date","duration_months","duration_min_months","duration_max_months"}
        instance=serializer.instance
        material_change=any(field in serializer.validated_data and serializer.validated_data[field] != getattr(instance,field) for field in sensitive)
        if material_change and not getattr(serializer,"verification_rechecked",False):
            serializer.save(status="draft",verification_status="unverified",verified_at=None)
            return
        verification=serializer.validated_data.get("verification_status",instance.verification_status)
        if verification=="unverified":
            verified_at=None
        elif material_change or getattr(serializer,"verification_rechecked",False) or verification!=instance.verification_status:
            verified_at=timezone.now()
        else:
            verified_at=instance.verified_at
        serializer.save(verified_at=verified_at)


class SavedOpportunityViewSet(ModelViewSet):
    serializer_class=SavedOpportunitySerializer; permission_classes=[IsAuthenticated]
    http_method_names=["get","post","delete","head","options"]
    def get_queryset(self): return SavedOpportunity.objects.filter(user=self.request.user).select_related("opportunity")
    def perform_create(self,s): s.save(user=self.request.user)

class ApplicationViewSet(ModelViewSet):
    serializer_class=ApplicationSerializer; permission_classes=[IsAuthenticated]
    http_method_names=["get","post","patch","delete","head","options"]
    def get_queryset(self): return Application.objects.filter(user=self.request.user).select_related("opportunity")
    def perform_create(self,s): s.save(user=self.request.user)

class StudentDocumentViewSet(ModelViewSet):
    serializer_class=StudentDocumentSerializer; permission_classes=[IsAuthenticated]
    http_method_names=["get","post","patch","delete","head","options"]
    def get_queryset(self): return StudentDocument.objects.filter(user=self.request.user)
    def perform_create(self,s): s.save(user=self.request.user)
    @action(detail=True,methods=["get"])
    def export(self,request,pk=None):
        document=self.get_object()
        export_format=(request.query_params.get("file_format") or request.query_params.get("format") or "docx").lower()
        safe_title=re.sub(r"[^A-Za-z0-9._-]+","_",document.title).strip("_") or "student-document"
        if export_format=="docx":
            from docx import Document
            output=BytesIO()
            file=Document()
            file.core_properties.title=document.title
            file.add_heading(document.title,0)
            for line in document.content.splitlines():
                clean=line.strip()
                if not clean:
                    file.add_paragraph()
                elif clean.startswith("## "):
                    file.add_heading(clean[3:].strip(),level=1)
                elif clean.isupper() and len(clean)<=72:
                    file.add_heading(clean,level=1)
                else:
                    file.add_paragraph(line)
            file.save(output)
            response=HttpResponse(output.getvalue(),content_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document")
            response["Content-Disposition"]=f'attachment; filename="{safe_title}.docx"'
            return response
        if export_format=="pdf":
            from reportlab.lib import colors
            from reportlab.lib.enums import TA_LEFT
            from reportlab.lib.pagesizes import A4
            from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
            from reportlab.lib.units import mm
            from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer
            from xml.sax.saxutils import escape
            output=BytesIO()
            pdf=SimpleDocTemplate(output,pagesize=A4,rightMargin=20*mm,leftMargin=20*mm,topMargin=18*mm,bottomMargin=18*mm,title=document.title,author="CampusFlow student workspace")
            styles=getSampleStyleSheet()
            body=ParagraphStyle("CampusBody",parent=styles["BodyText"],fontName="Helvetica",fontSize=9.5,leading=14,spaceAfter=5,textColor=colors.HexColor("#252a27"),alignment=TA_LEFT)
            heading=ParagraphStyle("CampusHeading",parent=styles["Heading2"],fontName="Helvetica-Bold",fontSize=11,leading=15,spaceBefore=10,spaceAfter=5,textColor=colors.HexColor("#405b49"))
            title_style=ParagraphStyle("CampusTitle",parent=styles["Title"],fontName="Helvetica-Bold",fontSize=20,leading=24,spaceAfter=14,textColor=colors.HexColor("#24382c"))
            story=[Paragraph(escape(document.title),title_style)]
            for line in document.content.splitlines():
                clean=line.strip()
                if not clean:
                    story.append(Spacer(1,4))
                    continue
                clean=unicodedata.normalize("NFC",clean).replace("’","'").replace("‘","'").replace("“",'"').replace("”",'"').replace("–","-").replace("—","-").replace("•","-")
                if clean.startswith("## "):
                    story.append(Paragraph(escape(clean[3:].strip()),heading))
                elif clean.isupper() and len(clean)<=72:
                    story.append(Paragraph(escape(clean),heading))
                else:
                    story.append(Paragraph(escape(clean),body))
            pdf.build(story)
            response=HttpResponse(output.getvalue(),content_type="application/pdf")
            response["Content-Disposition"]=f'attachment; filename="{safe_title}.pdf"'
            return response
        return Response({"detail":"Choose pdf or docx export."},status=400)

    @action(detail=False,methods=["post"])
    def generate_template(self,request):
        kind=request.data.get("kind")
        if kind not in {"cv","personal_statement","essay"}: return Response({"detail":"Choose cv, personal_statement or essay."},status=400)
        p=StudentProfile.objects.filter(owner=request.user).first()
        if not p: return Response({"detail":"Complete your student profile first."},status=400)
        if kind=="cv":
            content="\n".join([p.display_name.upper() or request.user.get_username(),"CONTACT\nEmail: "+(p.contact_email or "Add your email")+" | Phone: "+(p.phone or "Add your phone")+" | Location: "+(p.country_of_residence or "Add your location"),"SCHOOL\n"+(p.school_name or "Add your school"),"PROFILE\nWrite a concise, factual introduction.","EDUCATION\nCurrent level: "+(p.get_education_level_display() or "Add your education level"),"Graduation year: "+str(p.graduation_year or "Add expected year"),"SKILLS\n"+(", ".join(p.skills) or "Add skills you can demonstrate."),"EXPERIENCE & PROJECTS\n"+("\n".join(map(str,p.experiences)) or "Add real projects, volunteering or work."),"ACHIEVEMENTS\n"+("\n".join(map(str,p.achievements)) or "Add verifiable achievements."),"LANGUAGES\n"+(", ".join(p.languages) or "Add languages and proficiency."),"ACADEMIC RESULTS\n"+("\n".join(map(str,p.academic_results)) or "Add grades and academic results."),"TEST SCORES\n"+("\n".join(map(str,p.test_scores)) or "Add test scores."),"PORTFOLIO\n"+(p.portfolio_url or "Add a portfolio link, if available.")])
            title="My CV draft"
        else:
            content="PERSONAL STATEMENT WORKING DRAFT — YOUR ANSWERS\n\nAnswer these prompts in your own words before turning them into a statement. CampusFlow can help you organize and edit what you write, but it cannot know or invent your personal motivations.\n\n1. What do you want to study or achieve, and what is your personal reason for choosing it?\n2. Which specific experience, project or moment shaped this goal? What did YOU do, and what did you learn?\n3. Why this particular university or programme? Mention details you personally researched and can verify.\n4. What challenge, responsibility or decision has influenced the way you think? Share only what you are comfortable disclosing.\n5. What perspective, skills or contribution would you bring to this community? Give a real example.\n6. What do you hope to do with this opportunity, and what are your next steps?\n\nPROFILE CONTEXT — CHECK, EDIT AND APPROVE\nInterests: "+", ".join(p.fields_of_interest)+"\nSkills: "+", ".join(p.skills)+"\nExperiences: "+"; ".join(map(str,p.experiences))+"\nAchievements: "+"; ".join(map(str,p.achievements))+"\nAcademic results: "+"; ".join(map(str,p.academic_results))+"\nTest scores: "+"; ".join(map(str,p.test_scores))+"\n\nOnly you can answer questions about your motivations, personal experiences, preferences and circumstances. Do not claim experiences, results or motivations that are not yours. Verify every fact and approve the final text yourself. You must submit your application through the institution’s official channel."
            title="Personal statement draft" if kind=="personal_statement" else "Application essay draft"
        doc=StudentDocument.objects.create(user=request.user,kind=kind,title=title,content=content)
        return Response(StudentDocumentSerializer(doc).data,status=status.HTTP_201_CREATED)
