from io import BytesIO
import re
import unicodedata

from django.db.models import Q, CharField, Sum
from django.http import HttpResponse
from django.db.models.functions import Cast
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.permissions import IsAdminUser,IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet
from rest_framework.views import APIView
from apps.files.models import FileAsset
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
        q = unicodedata.normalize("NFKC", self.request.query_params.get("q", "")).strip()
        if q:
            # Treat a search as a set of meaningful words rather than requiring
            # the entire phrase to appear in one field. This makes searches such
            # as "Harvard business", "engineering in Germany" and university
            # names more forgiving without returning unrelated records.
            ignored = {"a", "an", "and", "at", "for", "in", "of", "on", "or", "the", "to", "university", "universities", "college", "school", "programme", "program"}
            tokens = [token for token in re.findall(r"[\w'-]+", q.casefold()) if len(token) > 1 and token not in ignored]
            for token in tokens:
                term = (
                    Q(title__icontains=token)
                    | Q(organization__icontains=token)
                    | Q(summary__icontains=token)
                    | Q(description__icontains=token)
                    | Q(country__icontains=token)
                    | Q(city__icontains=token)
                    | Q(academic_requirements__icontains=token)
                    | Q(source_name__icontains=token)
                )
                qs = qs.filter(term)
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
        locations=Opportunity.objects.filter(status="published").exclude(country="").exclude(city="").values_list("country","city").distinct()
        cities_by_country={}
        for country,city in locations:
            cities_by_country.setdefault(country,[]).append(city)
        for country in cities_by_country:
            cities_by_country[country]=sorted(set(cities_by_country[country]))
        return Response({"countries":list(countries),"cities_by_country":cities_by_country})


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
        export_format=request.query_params.get("file_format","docx").lower()
        safe_title=re.sub(r"[^A-Za-z0-9._-]+","_",document.title).strip("_") or "student-document"
        if export_format=="docx":
            from docx import Document
            from docx.oxml import OxmlElement
            from docx.oxml.ns import qn
            output=BytesIO()
            file=Document()
            file.core_properties.title=document.title
            file.add_heading(document.title,0)
            def add_section_heading(label):
                paragraph=file.add_heading(label,level=1)
                borders=OxmlElement("w:pBdr")
                bottom=OxmlElement("w:bottom")
                bottom.set(qn("w:val"),"single")
                bottom.set(qn("w:sz"),"5")
                bottom.set(qn("w:space"),"5")
                bottom.set(qn("w:color"),"D8E0D8")
                borders.append(bottom)
                paragraph._p.get_or_add_pPr().append(borders)
            for line in document.content.splitlines():
                clean=line.strip()
                if not clean:
                    file.add_paragraph()
                elif clean.startswith("## "):
                    add_section_heading(clean[3:].strip())
                elif clean.isupper() and len(clean)<=72:
                    add_section_heading(clean)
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
            from reportlab.platypus import HRFlowable, Paragraph, SimpleDocTemplate, Spacer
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
                    story.append(HRFlowable(width="100%",thickness=0.6,color=colors.HexColor("#d8e0d8"),spaceBefore=1,spaceAfter=7))
                elif clean.isupper() and len(clean)<=72:
                    story.append(Paragraph(escape(clean),heading))
                    story.append(HRFlowable(width="100%",thickness=0.6,color=colors.HexColor("#d8e0d8"),spaceBefore=1,spaceAfter=7))
                else:
                    story.append(Paragraph(escape(clean),body))
            pdf.build(story)
            response=HttpResponse(output.getvalue(),content_type="application/pdf")
            response["Content-Disposition"]=f'attachment; filename="{safe_title}.pdf"'
            return response
        return Response({"detail":"Choose pdf or docx export."},status=400)

    @action(detail=False,methods=["post"],url_path="import_cv")
    def import_cv(self,request):
        upload=request.FILES.get("upload")
        if not upload:
            return Response({"detail":"Choose a PDF, DOCX or TXT CV to import."},status=400)
        if upload.size>FileAsset.MAX_FILE_SIZE:
            return Response({"detail":"Each file must be 5 MB or smaller."},status=400)
        used=FileAsset.objects.filter(owner=request.user).aggregate(total=Sum("size"))["total"] or 0
        if used+upload.size>FileAsset.OWNER_QUOTA:
            return Response({"detail":"Your Files storage limit is 25 MB per account."},status=400)
        filename=upload.name or "student-cv"
        suffix=filename.lower().rsplit(".",1)[-1] if "." in filename else ""
        raw=upload.read()
        try:
            if suffix=="docx":
                from docx import Document
                source=Document(BytesIO(raw))
                extracted="\n".join(paragraph.text for paragraph in source.paragraphs if paragraph.text.strip())
                for table in source.tables:
                    for row in table.rows:
                        values=[cell.text.strip() for cell in row.cells if cell.text.strip()]
                        if values:
                            extracted+="\n"+" | ".join(values)
            elif suffix=="pdf":
                from pypdf import PdfReader
                reader=PdfReader(BytesIO(raw))
                extracted="\n".join(page.extract_text() or "" for page in reader.pages).strip()
            elif suffix=="txt":
                extracted=raw.decode("utf-8-sig")
            else:
                return Response({"detail":"Supported CV formats are PDF, DOCX and TXT. You can still store other formats in Files."},status=400)
        except Exception:
            return Response({"detail":"The CV file could not be read. Try exporting it as a text-based PDF, DOCX or TXT file."},status=400)
        if not extracted.strip():
            return Response({"detail":"No selectable text could be extracted. Scanned image-only PDFs are not supported for import yet; you can attach the original file in Files instead."},status=400)
        if len(extracted)>100000:
            return Response({"detail":"The extracted CV text exceeds the 100,000-character draft limit. Shorten the document and try again; the original file has not been stored."},status=400)
        asset=FileAsset.objects.create(
            owner=request.user,
            original_name=filename[:255],
            content_type=upload.content_type or "application/octet-stream",
            size=len(raw),
            data=raw,
        )
        profile=StudentProfile.objects.filter(owner=request.user).first()
        content="\n\n".join([
            "## PERSONAL INFORMATION\nFull name: "+(profile.display_name if profile else "")+"\nFirst name: \nLast name: \nNationality: "+(profile.nationality if profile else "")+"\nLocation: "+(profile.country_of_residence if profile else ""),
            "## CONTACT DETAILS\nEmail: "+(profile.contact_email if profile else "")+"\nPhone: "+(profile.phone if profile else "")+"\nPortfolio: "+(profile.portfolio_url if profile else ""),
            "## EDUCATION\nSchool / institution: "+(profile.school_name if profile else "")+"\nQualification: "+(profile.qualification_name if profile else "")+"\nGraduation year: "+(str(profile.graduation_year or "") if profile else ""),
            "## IMPORTED CV CONTENT — REVIEW AND ORGANISE\n"+extracted.strip(),
            "## ATTACHED SOURCE FILE\nFilename: "+filename+"\nFiles library: /files?file="+str(asset.id),
        ])
        if len(content)>100000:
            asset.delete()
            return Response({"detail":"The imported CV and profile details exceed the 100,000-character draft limit. Shorten the CV or profile and try again; the original file was not retained."},status=400)
        document=StudentDocument.objects.create(user=request.user,kind="cv",title="Imported CV draft",content=content)
        return Response(StudentDocumentSerializer(document).data,status=status.HTTP_201_CREATED)

    @action(detail=False,methods=["post"])
    def generate_template(self,request):
        if not isinstance(request.data, dict):
            return Response({"detail":"Choose cv, personal_statement or essay."},status=400)
        kind=request.data.get("kind")
        if kind not in {"cv","personal_statement","essay"}: return Response({"detail":"Choose cv, personal_statement or essay."},status=400)
        p=StudentProfile.objects.filter(owner=request.user).first()
        if not p: return Response({"detail":"Complete your student profile first."},status=400)
        if kind=="cv":
            content="\n\n".join([
                "## PERSONAL INFORMATION\nFull name: "+(p.display_name or "")+"\nFirst name: \nLast name: \nNationality: "+(p.nationality or "")+"\nLocation: "+(p.country_of_residence or ""),
                "## CONTACT DETAILS\nEmail: "+(p.contact_email or "")+"\nPhone: "+(p.phone or "")+"\nPortfolio: "+(p.portfolio_url or ""),
                "## PROFESSIONAL PROFILE\nWrite a concise introduction focused on your real strengths, interests and goals.",
                "## EDUCATION\nSchool / institution: "+(p.school_name or "")+"\nQualification: "+(p.qualification_name or p.get_education_level_display())+"\nGraduation year: "+str(p.graduation_year or "")+"\nOverall grade: "+(str(p.overall_grade or "")+("/"+str(p.grade_scale) if p.grade_scale else "")),
                "## EXPERIENCE & PROJECTS\n"+("\n".join(map(str,p.experiences)) or "Add your roles, projects, volunteering or work experience. For each entry, include dates, responsibilities and measurable contributions where possible."),
                "## SKILLS\n"+("\n".join(map(str,p.skills)) or "List practical skills you can demonstrate."),
                "## LANGUAGES\n"+("\n".join(map(str,p.languages)) or "List each language and your honest proficiency level."),
                "## ACHIEVEMENTS & ACTIVITIES\n"+("\n".join(map(str,p.achievements)) or "Add awards, clubs, competitions, volunteering and leadership activities."),
                "## ACADEMIC RESULTS\n"+("\n".join(map(str,p.academic_results)) or "Add subjects and grades, with the grading scale."),
                "## TEST SCORES\n"+("\n".join(map(str,p.test_scores)) or "Add IELTS, TOEFL, Duolingo English Test or other verified scores, with test dates."),
                "## REFERENCES\nAvailable upon request (only if appropriate and agreed with your referees)."
            ])
            title="My CV draft"
        elif kind=="personal_statement":
            content="\n\n".join([
                "## 1. YOUR ACADEMIC GOAL\nWhat do you want to study or achieve, and why does this matter to you?",
                "## 2. WHY THIS FIELD\nWhich interests, questions or experiences led you towards this subject?",
                "## 3. WHY THIS UNIVERSITY OR PROGRAMME\nName specific courses, learning opportunities or values you personally researched. Explain why they matter to your goals.",
                "## 4. EXPERIENCE & EVIDENCE\nDescribe one or two real projects, responsibilities or experiences. What did you do, what changed, and what did you learn?",
                "## 5. YOUR CONTRIBUTION\nWhat perspective, skills or contribution would you bring to this academic community? Give a concrete example.",
                "## 6. FUTURE PLANS\nWhat do you hope to learn and how will you use it?",
                "## PROFILE FACTS — CHECK AND PERSONALISE\nInterests: "+", ".join(p.fields_of_interest)+"\nSkills: "+", ".join(p.skills)+"\nExperiences: "+"; ".join(map(str,p.experiences))+"\nAchievements: "+"; ".join(map(str,p.achievements))+"\nAcademic results: "+"; ".join(map(str,p.academic_results))+"\nTest scores: "+"; ".join(map(str,p.test_scores)),
                "## FINAL REVIEW\nUse your own voice. Do not claim experiences, results or motivations that are not yours. Verify every fact and tailor this statement to the programme. You must submit your application through the institution’s official channel."
            ])
            title="Personal statement draft"
        else:
            content="\n\n".join([
                "## ESSAY QUESTION\nPaste the exact question and word limit here.",
                "## MAIN ARGUMENT\nWhat is the central point you want the reader to understand?",
                "## EXAMPLE 1\nDescribe a real example and what it demonstrates.",
                "## EXAMPLE 2\nAdd another relevant example, if useful.",
                "## REFLECTION\nWhat did you learn, reconsider or change as a result?",
                "## CONCLUSION\nConnect your answer to the opportunity and its requirements.",
                "## FINAL REVIEW\nAnswer the exact prompt, respect the word limit, use only truthful personal details and review the final version yourself."
            ])
            title="Application essay draft"
        if len(content)>100000:
            return Response({"detail":"Your profile information is too long to fit into one draft. Shorten the profile lists and try again."},status=400)
        doc=StudentDocument.objects.create(user=request.user,kind=kind,title=title,content=content)
        return Response(StudentDocumentSerializer(doc).data,status=status.HTTP_201_CREATED)
