from datetime import date,timedelta
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APITestCase
from django.core.files.uploadedfile import SimpleUploadedFile
from apps.files.models import FileAsset
from .models import Application,Opportunity,StudentDocument,StudentProfile
from .matching import match_opportunity
from .serializers import OpportunitySerializer
User=get_user_model()
class JourneyApiTests(APITestCase):
    def setUp(self):
        self.user=User.objects.create_user(username="journey-student",password="Test-password-2026!")
        self.other=User.objects.create_user(username="journey-other",password="Test-password-2026!")
        self.client.force_authenticate(self.user)
        self.op=Opportunity.objects.create(category="scholarship",title="Future Scholarship",organization="Example Foundation",summary="Funding for high school students",official_url="https://example.org/apply",eligible_countries=["Senegal"],education_levels=["high_school"],fields_of_study=["business"],languages=["English"],min_age=16,max_age=20,funding="full",deadline=date.today()+timedelta(days=30),status="published",verification_status="public_source",verified_at=timezone.now())
    def test_profile_is_private_and_persists(self):
        r=self.client.patch("/api/v1/journey/profile/",{"nationality":"Senegal","education_level":"high_school","age":18},format="json")
        self.assertEqual(r.status_code,200)
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.get("/api/v1/journey/profile/").data["nationality"],"")
    def test_profile_rejects_non_text_or_oversized_list_items(self):
        non_text = self.client.patch(
            "/api/v1/journey/profile/",
            {"languages": [{"language": "English"}]},
            format="json",
        )
        self.assertEqual(non_text.status_code, 400)
        oversized = self.client.patch(
            "/api/v1/journey/profile/",
            {"experiences": ["x" * 2001]},
            format="json",
        )
        self.assertEqual(oversized.status_code, 400)
        too_many = self.client.patch(
            "/api/v1/journey/profile/",
            {"skills": ["skill"] * 51},
            format="json",
        )
        self.assertEqual(too_many.status_code, 400)

    def test_student_document_content_is_bounded(self):
        response = self.client.post(
            "/api/v1/journey/documents/",
            {"kind": "essay", "title": "Oversized draft", "content": "x" * 100001},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertFalse(StudentDocument.objects.filter(title="Oversized draft").exists())

    def test_profile_combined_list_text_is_bounded(self):
        response = self.client.patch(
            "/api/v1/journey/profile/",
            {"experiences": ["x" * 2000] * 26},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        profile = StudentProfile.objects.get(owner=self.user)
        self.assertEqual(profile.experiences, [])

    def test_profile_rejects_invalid_grade_scale_and_negative_budget(self):
        invalid_scale = self.client.patch(
            "/api/v1/journey/profile/",
            {"overall_grade": "18", "grade_scale": "0"},
            format="json",
        )
        self.assertEqual(invalid_scale.status_code, 400)
        grade_above_scale = self.client.patch(
            "/api/v1/journey/profile/",
            {"overall_grade": "21", "grade_scale": "20"},
            format="json",
        )
        self.assertEqual(grade_above_scale.status_code, 400)
        negative_budget = self.client.patch(
            "/api/v1/journey/profile/",
            {"annual_budget": "-1"},
            format="json",
        )
        self.assertEqual(negative_budget.status_code, 400)

    def test_opportunity_search_filters_by_destination_field_year_duration_and_format(self):
        StudentProfile.objects.create(owner=self.user,nationality="Senegal",education_level="undergraduate",age=20)
        target=Opportunity.objects.create(category="internship",title="Summer Research Internship",organization="Research Institute",country="Singapore",city="Singapore",delivery_mode="in_person",duration_min_months=2,duration_max_months=6,summary="Research placement in climate science",official_url="https://example.org/research",fields_of_study=["climate science"],funding="partial",program_year=2027,award_basis="merit_based",status="published")
        response=self.client.get("/api/v1/journey/opportunities/matches/?country=Singapore&city=Singapore&field=climate&year=2027&duration_months=4&funding=partial&award_basis=merit_based&delivery=in_person")
        self.assertEqual(response.status_code,200)
        self.assertEqual([item["opportunity"]["id"] for item in response.data["matches"]],[target.id])

    def test_paid_internship_is_not_marked_unfunded_when_student_needs_funding(self):
        profile=StudentProfile.objects.create(owner=self.user,nationality="Senegal",education_level="undergraduate",age=20,funding_needed=True)
        paid=Opportunity.objects.create(category="internship",title="Paid research role",organization="Institute",country="Germany",summary="Paid role",official_url="https://example.org",eligible_countries=["worldwide"],education_levels=["undergraduate"],funding="none",compensation_type="paid",status="published")
        result=match_opportunity(profile,paid)
        self.assertNotIn("Your profile requests funding, but this opportunity is listed as unfunded.",result["blockers"])

    def test_competition_is_not_blocked_by_student_tuition_funding_preference(self):
        profile=StudentProfile.objects.create(owner=self.user,nationality="Senegal",education_level="high_school",age=17,funding_needed=True)
        competition=Opportunity.objects.create(category="competition",title="Global student challenge",organization="Organizer",country="Worldwide",summary="Online challenge",official_url="https://example.org",eligible_countries=["worldwide"],education_levels=["high_school"],funding="none",status="published")
        result=match_opportunity(profile,competition)
        self.assertNotIn("Your profile requests funding, but this opportunity is listed as unfunded.",result["blockers"])

    def test_opportunity_curation_is_staff_only(self):
        response=self.client.get("/api/v1/journey/curation/")
        self.assertEqual(response.status_code,403)

    def test_staff_can_create_public_source_record_and_edits_reset_verification(self):
        self.user.is_staff=True; self.user.save(update_fields=["is_staff"])
        payload={"category":"internship","title":"Curated research role","organization":"Research Centre","country":"Germany","summary":"A verified opportunity.","official_url":"https://example.org/role","source_name":"Official opportunity page","source_url":"https://example.org/role","verification_status":"public_source","status":"published"}
        response=self.client.post("/api/v1/journey/curation/",payload,format="json")
        self.assertEqual(response.status_code,201,response.data)
        opportunity=Opportunity.objects.get(pk=response.data["id"])
        self.assertEqual(opportunity.created_by,self.user)
        self.assertIsNotNone(opportunity.verified_at)
        edited=self.client.patch(f"/api/v1/journey/curation/{opportunity.id}/",{"official_url":"https://example.org/updated"},format="json")
        self.assertEqual(edited.status_code,200,edited.data)
        opportunity.refresh_from_db()
        self.assertEqual(opportunity.verification_status,"unverified")
        self.assertEqual(opportunity.status,"draft")
        self.assertIsNone(opportunity.verified_at)

    def test_staff_cannot_publish_unverified_opportunity(self):
        self.user.is_staff=True; self.user.save(update_fields=["is_staff"])
        response=self.client.post("/api/v1/journey/curation/",{"category":"internship","title":"Unverified listing","organization":"Unknown","summary":"Draft","official_url":"https://example.org","status":"published","verification_status":"unverified"},format="json")
        self.assertEqual(response.status_code,400)
        self.assertIn("verification_status",response.data)

    def test_staff_can_keep_materially_updated_record_published_after_explicit_reverification(self):
        self.user.is_staff=True; self.user.save(update_fields=["is_staff"])
        payload={"category":"internship","title":"Rechecked role","organization":"Research Centre","summary":"Original summary.","official_url":"https://example.org/role","source_name":"Official page","source_url":"https://example.org/role","verification_status":"public_source","status":"published"}
        created=self.client.post("/api/v1/journey/curation/",payload,format="json")
        self.assertEqual(created.status_code,201,created.data)
        opportunity=Opportunity.objects.get(pk=created.data["id"])
        previous=opportunity.verified_at
        updated=self.client.patch(f"/api/v1/journey/curation/{opportunity.id}/",{"summary":"Updated after checking official source.","status":"published","verification_status":"public_source","verification_rechecked":True},format="json")
        self.assertEqual(updated.status_code,200,updated.data)
        opportunity.refresh_from_db()
        self.assertEqual(opportunity.status,"published")
        self.assertEqual(opportunity.verification_status,"public_source")
        self.assertGreaterEqual(opportunity.verified_at,previous)

    def test_institution_confirmation_requires_internal_evidence(self):
        self.user.is_staff=True; self.user.save(update_fields=["is_staff"])
        response=self.client.post("/api/v1/journey/curation/",{"category":"scholarship","title":"Test award","organization":"University","summary":"Test","official_url":"https://example.org","verification_status":"partner_confirmed","status":"draft"},format="json")
        self.assertEqual(response.status_code,400)
        self.assertIn("verification_notes",response.data)

    def test_unverified_or_stale_opportunity_cannot_be_labeled_likely_eligible(self):
        profile = StudentProfile.objects.create(
            owner=self.user,
            nationality="Senegal",
            education_level="high_school",
            age=18,
            fields_of_interest=["business"],
            languages=["English"],
            funding_needed=True,
        )
        self.op.verification_status = "unverified"
        self.op.verified_at = None
        self.op.save(update_fields=["verification_status", "verified_at"])
        result = match_opportunity(profile, self.op)
        self.assertEqual(result["eligibility"], "needs_review")
        self.assertTrue(any("has not been verified recently" in item for item in result["missing_information"]))

        self.op.verification_status = "public_source"
        self.op.verified_at = timezone.now() - timedelta(days=31)
        self.op.save(update_fields=["verification_status", "verified_at"])
        result = match_opportunity(profile, self.op)
        self.assertEqual(result["eligibility"], "needs_review")
        self.assertTrue(any("older than 30 days" in item for item in result["missing_information"]))

    def test_public_source_verification_expires_after_30_days(self):
        self.op.verified_at=timezone.now()-timedelta(days=31); self.op.verification_status="public_source"; self.op.save(update_fields=["verified_at","verification_status"])
        data=OpportunitySerializer(self.op).data
        self.assertFalse(data["is_verified"])
        self.assertIn("review due",data["verification_label"])

    def test_matching_explains_why(self):
        self.client.patch("/api/v1/journey/profile/",{"nationality":"Senegal","education_level":"high_school","age":18,"fields_of_interest":["business"],"languages":["English"],"funding_needed":True},format="json")
        r=self.client.get("/api/v1/journey/opportunities/matches/")
        self.assertEqual(r.status_code,200)
        self.assertEqual(r.data["matches"][0]["match"]["eligibility"],"likely_eligible")
        self.assertTrue(r.data["matches"][0]["match"]["reasons"])
    def test_international_eligibility_compares_nationality_with_host_country(self):
        profile = StudentProfile.objects.create(
            owner=self.user,
            nationality="United Kingdom",
            country_of_residence="France",
            education_level="undergraduate",
            age=20,
        )
        programme_in_france = Opportunity.objects.create(
            category="university",
            title="International programme in France",
            organization="French University",
            country="France",
            summary="International admissions",
            official_url="https://example.org/france",
            eligible_countries=["international"],
            status="published",
        )
        result = match_opportunity(profile, programme_in_france)
        self.assertNotIn("Published country eligibility does not include your country.", result["blockers"])
        self.assertIn("Your country is included in the published eligibility.", result["reasons"])

        programme_in_uk = Opportunity.objects.create(
            category="university",
            title="International programme in the UK",
            organization="UK University",
            country="United Kingdom",
            summary="International admissions",
            official_url="https://example.org/uk",
            eligible_countries=["international"],
            status="published",
        )
        result = match_opportunity(profile, programme_in_uk)
        self.assertIn("Published country eligibility does not include your country.", result["blockers"])

    def test_international_eligibility_with_missing_destination_requires_review(self):
        profile = StudentProfile.objects.create(
            owner=self.user,
            nationality="Senegal",
            education_level="undergraduate",
        )
        opportunity = Opportunity.objects.create(
            category="university",
            title="International programme with unspecified location",
            organization="Example University",
            summary="International admissions",
            official_url="https://example.org/international",
            eligible_countries=["international"],
            status="published",
        )
        result = match_opportunity(profile, opportunity)
        self.assertEqual(result["eligibility"], "needs_review")
        self.assertTrue(any("Confirm international-applicant eligibility" in item for item in result["missing_information"]))

    def test_international_eligibility_needs_nationality_not_only_residence(self):
        profile = StudentProfile.objects.create(
            owner=self.user,
            country_of_residence="France",
            education_level="undergraduate",
        )
        opportunity = Opportunity.objects.create(
            category="university",
            title="International programme in France",
            organization="French University",
            country="France",
            summary="International admissions",
            official_url="https://example.org/france",
            eligible_countries=["international"],
            status="published",
        )
        result = match_opportunity(profile, opportunity)
        self.assertEqual(result["eligibility"], "needs_review")
        self.assertTrue(any("Confirm international-applicant eligibility" in item for item in result["missing_information"]))

    def test_country_age_and_expired_deadline_are_blockers(self):
        p=StudentProfile.objects.create(owner=self.user,nationality="Senegal",education_level="high_school",age=18)
        self.op.eligible_countries=["Canada"]; self.op.deadline=date.today()-timedelta(days=1); self.op.save()
        m=match_opportunity(p,self.op)
        self.assertEqual(m["eligibility"],"ineligible"); self.assertGreaterEqual(len(m["blockers"]),2)
    def test_numeric_grade_threshold_uses_matching_scale_and_explains_subject_review(self):
        profile=StudentProfile.objects.create(owner=self.user,nationality="Senegal",education_level="high_school",age=18,qualification_name="Senegal Baccalauréat",overall_grade=17,grade_scale=20)
        self.op.minimum_grade=16
        self.op.minimum_grade_scale=20
        self.op.accepted_qualifications=["Senegal Baccalauréat"]
        self.op.academic_requirements="Good scores in each subject."
        self.op.save()
        result=match_opportunity(profile,self.op)
        self.assertIn("Your recorded overall grade meets the published minimum.",result["reasons"])
        self.assertTrue(any("subject-level marks" in item for item in result["missing_information"]))
        profile.grade_scale=100
        profile.save()
        result=match_opportunity(profile,self.op)
        self.assertTrue(any("grading scale differs" in item for item in result["missing_information"]))

    def test_student_can_export_own_documents_as_docx_and_pdf(self):
        document=StudentDocument.objects.create(user=self.user,kind="cv",title="My CV",content="MY PROFILE\nA factual student CV\nEDUCATION\nBachelor's degree")
        docx=self.client.get(f"/api/v1/journey/documents/{document.id}/export/?file_format=docx")
        self.assertEqual(docx.status_code,200)
        self.assertEqual(docx["Content-Type"],"application/vnd.openxmlformats-officedocument.wordprocessingml.document")
        self.assertTrue(docx.content.startswith(b"PK"))
        pdf=self.client.get(f"/api/v1/journey/documents/{document.id}/export/?file_format=pdf")
        self.assertEqual(pdf.status_code,200)
        self.assertEqual(pdf["Content-Type"],"application/pdf")
        self.assertTrue(pdf.content.startswith(b"%PDF"))

    def test_student_cannot_read_update_or_delete_another_users_application_or_document(self):
        other_application = Application.objects.create(
            user=self.other,
            opportunity=self.op,
            status="preparing",
            notes="Private application notes",
        )
        other_document = StudentDocument.objects.create(
            user=self.other,
            application=other_application,
            kind="personal_statement",
            title="Private statement",
            content="Private student information",
        )

        application_url = f"/api/v1/journey/applications/{other_application.id}/"
        document_url = f"/api/v1/journey/documents/{other_document.id}/"
        self.assertEqual(self.client.get(application_url).status_code, 404)
        self.assertEqual(self.client.patch(application_url, {"notes": "Intrusion"}, format="json").status_code, 404)
        self.assertEqual(self.client.delete(application_url).status_code, 404)
        self.assertEqual(self.client.get(document_url).status_code, 404)
        self.assertEqual(self.client.patch(document_url, {"content": "Intrusion"}, format="json").status_code, 404)
        self.assertEqual(self.client.delete(document_url).status_code, 404)

        other_application.refresh_from_db()
        other_document.refresh_from_db()
        self.assertEqual(other_application.notes, "Private application notes")
        self.assertEqual(other_document.content, "Private student information")

    def test_student_cannot_attach_document_to_another_users_application(self):
        other_application = Application.objects.create(
            user=self.other,
            opportunity=self.op,
            status="preparing",
        )
        response = self.client.post(
            "/api/v1/journey/documents/",
            {
                "application": other_application.id,
                "kind": "essay",
                "title": "Attempted cross-account document",
                "content": "Should not be saved.",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertFalse(StudentDocument.objects.filter(title="Attempted cross-account document").exists())

    def test_student_cannot_export_another_users_document(self):
        document=StudentDocument.objects.create(user=self.other,kind="cv",title="Private CV",content="Private information")
        response=self.client.get(f"/api/v1/journey/documents/{document.id}/export/?file_format=pdf")
        self.assertEqual(response.status_code,404)

    def test_student_can_save_and_track_application_privately(self):
        r=self.client.post("/api/v1/journey/saved-opportunities/",{"opportunity":self.op.id},format="json"); self.assertEqual(r.status_code,201)
        a=self.client.post("/api/v1/journey/applications/",{"opportunity":self.op.id,"status":"preparing"},format="json"); self.assertEqual(a.status_code,201)
        self.client.force_authenticate(self.other); self.assertEqual(self.client.get("/api/v1/journey/applications/").data,[])
    def test_generate_template_rejects_non_object_payload(self):
        response = self.client.post(
            "/api/v1/journey/documents/generate_template/",
            ["unexpected", "payload"],
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data, {"detail": "Choose cv, personal_statement or essay."})
        self.assertFalse(StudentDocument.objects.filter(user=self.user).exists())

    def test_cv_and_statement_templates_use_only_profile_facts_and_prompts(self):
        self.client.patch("/api/v1/journey/profile/",{"display_name":"A Student","skills":["Research"],"experiences":["Sourcea project"]},format="json")
        cv=self.client.post("/api/v1/journey/documents/generate_template/",{"kind":"cv"},format="json")
        self.assertEqual(cv.status_code,201); self.assertIn("Sourcea project",cv.data["content"])
        ps=self.client.post("/api/v1/journey/documents/generate_template/",{"kind":"personal_statement"},format="json")
        self.assertEqual(ps.status_code,201); self.assertIn("Do not claim experiences",ps.data["content"])

    def test_opportunity_exposes_verification_level_without_internal_notes(self):
        response=self.client.get("/api/v1/journey/opportunities/")
        self.assertEqual(response.status_code,200)
        item=response.data[0] if isinstance(response.data,list) else response.data["results"][0]
        self.assertIn("verification_status",item)
        self.assertIn("verification_label",item)
        self.assertNotIn("verification_notes",item)

    def test_matching_score_is_explicitly_not_an_admission_probability(self):
        profile=StudentProfile.objects.create(owner=self.user,nationality="Senegal",education_level="high_school",age=18)
        result=match_opportunity(profile,self.op)
        self.assertIn("not an admission",result["disclaimer"].lower())
        self.assertIn("not an admission",result["score_meaning"].lower())


    def test_matches_creates_a_profile_and_returns_catalogue_without_a_saved_profile(self):
        response = self.client.get("/api/v1/journey/opportunities/matches/")
        self.assertEqual(response.status_code, 200)
        self.assertTrue(StudentProfile.objects.filter(owner=self.user).exists())
        self.assertTrue(any(item["opportunity"]["id"] == self.op.id for item in response.data["matches"]))

    def test_search_by_university_name_returns_directory_entry(self):
        university = Opportunity.objects.create(
            category="university",
            title="International undergraduate admissions — Example University",
            organization="Example University",
            country="France",
            city="Paris",
            summary="International undergraduate admissions information.",
            official_url="https://example.edu/admissions",
            status="published",
            verification_status="public_source",
            verified_at=timezone.now(),
        )
        response = self.client.get("/api/v1/journey/opportunities/matches/?q=Example%20University")
        self.assertEqual(response.status_code, 200)
        self.assertIn(university.id, [item["opportunity"]["id"] for item in response.data["matches"]])

    def test_city_suggestions_are_grouped_by_country(self):
        Opportunity.objects.create(
            category="university",
            title="Berlin University",
            organization="Berlin University",
            country="Germany",
            city="Berlin",
            summary="International admissions.",
            official_url="https://example.edu",
            status="published",
        )
        response = self.client.get("/api/v1/journey/opportunities/locations/")
        self.assertEqual(response.status_code, 200)
        self.assertIn("Berlin", response.data["cities_by_country"]["Germany"])

    def test_document_export_accepts_frontend_format_parameter(self):
        document = StudentDocument.objects.create(user=self.user, kind="cv", title="Export test", content="## CONTACT DETAILS\nEmail: student@example.org")
        response = self.client.get(f"/api/v1/journey/documents/{document.id}/export/?file_format=pdf")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Content-Type"], "application/pdf")
        self.assertTrue(response.content.startswith(b"%PDF"))

    def test_structured_document_templates_include_separate_sections(self):
        StudentProfile.objects.create(owner=self.user, display_name="A Student", contact_email="student@example.org")
        cv = self.client.post("/api/v1/journey/documents/generate_template/", {"kind": "cv"}, format="json")
        self.assertEqual(cv.status_code, 201)
        self.assertIn("## PERSONAL INFORMATION", cv.data["content"])
        self.assertIn("## CONTACT DETAILS", cv.data["content"])
        self.assertIn("## EDUCATION", cv.data["content"])
        statement = self.client.post("/api/v1/journey/documents/generate_template/", {"kind": "personal_statement"}, format="json")
        self.assertEqual(statement.status_code, 201)
        self.assertIn("## 1. YOUR ACADEMIC GOAL", statement.data["content"])
        self.assertIn("## 6. FUTURE PLANS", statement.data["content"])

    def test_student_can_update_own_document_draft(self):
        document = StudentDocument.objects.create(user=self.user, kind="cv", title="Old title", content="Old content")
        response = self.client.patch(
            f"/api/v1/journey/documents/{document.id}/",
            {"title": "Updated CV", "content": "## CONTACT DETAILS\nEmail: updated@example.org"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        document.refresh_from_db()
        self.assertEqual(document.title, "Updated CV")
        self.assertIn("updated@example.org", document.content)


    def test_oversized_final_cv_draft_does_not_leave_an_orphaned_file(self):
        StudentProfile.objects.create(
            owner=self.user,
            display_name="A" * 120,
            school_name="B" * 180,
            contact_email="student@example.org",
            phone="1" * 40,
            portfolio_url="https://example.org/" + "p" * 450,
            nationality="Senegal",
            country_of_residence="Senegal",
            qualification_name="C" * 120,
        )
        upload = SimpleUploadedFile(
            "large-cv.txt",
            b"X" * 99999,
            content_type="text/plain",
        )
        response = self.client.post(
            "/api/v1/journey/documents/import_cv/",
            {"upload": upload},
            format="multipart",
        )
        self.assertEqual(response.status_code, 400)
        self.assertFalse(FileAsset.objects.filter(owner=self.user, original_name="large-cv.txt").exists())
        self.assertFalse(StudentDocument.objects.filter(user=self.user, title="Imported CV draft").exists())

    def test_student_can_import_a_text_cv_into_an_editable_draft_and_files(self):
        upload = SimpleUploadedFile(
            "existing-cv.txt",
            b"Jane Example\nEmail: jane@example.org\nEducation: Secondary school\nSkills: Research and writing",
            content_type="text/plain",
        )
        response = self.client.post(
            "/api/v1/journey/documents/import_cv/",
            {"upload": upload},
            format="multipart",
        )
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data["kind"], "cv")
        self.assertIn("Jane Example", response.data["content"])
        self.assertIn("IMPORTED CV CONTENT", response.data["content"])
        self.assertIn("/files?file=", response.data["content"])
        self.assertTrue(FileAsset.objects.filter(owner=self.user, original_name="existing-cv.txt").exists())


    def test_global_university_directory_contains_multiple_regions_and_searchable_aliases(self):
        universities = Opportunity.objects.filter(category="university", status="published")
        self.assertGreaterEqual(universities.count(), 33)
        self.assertTrue(Opportunity.objects.filter(category="internship", organization="CERN", deadline=date(2027, 1, 21)).exists())
        self.assertTrue(Opportunity.objects.filter(category="internship", organization="King Abdullah University of Science and Technology (KAUST)").exists())
        response = self.client.get("/api/v1/journey/opportunities/matches/?q=NUS")
        self.assertEqual(response.status_code, 200)
        self.assertTrue(any(item["opportunity"]["organization"] == "National University of Singapore" for item in response.data["matches"]))
