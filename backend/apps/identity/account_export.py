"""Owner-scoped account data export.

This first version is intentionally synchronous and bounded. It exports only
explicitly allowlisted records owned/authored by the authenticated user. It
never exports authentication secrets, provider API keys, invitation digests,
or other users' records.
"""
import io
import json
import zipfile
from pathlib import PurePosixPath

from django.core.serializers.json import DjangoJSONEncoder
from django.http import HttpResponse
from django.utils import timezone
from django.db.models import Sum
from rest_framework import serializers, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from apps.ai.models import AIUsageRecord, ProviderCredential
from apps.announcements.models import AnnouncementPreference
from apps.boxes.models import Box
from apps.core.models import ActivityEvent, UserPreference
from apps.feedback.models import FeedbackReply, FeedbackSubmission
from apps.files.models import FileAsset, FileFolder
from apps.ideas.models import Idea, IdeaComment
from apps.journey.models import Application, SavedOpportunity, StudentDocument, StudentProfile
from apps.meetings.models import MeetingInvitation, MeetingRoom
from apps.notes.models import Note
from apps.pages.models import Page
from apps.projects.models import Project, Task
from apps.study.models import Course, StudyItem, WeeklyStudyGoal
from apps.workspaces.models import (
    DesignDocument,
    StudioBoard,
    Workspace,
    WorkspaceInvitation,
    WorkspaceMembership,
)

MAX_EXPORT_FILE_BYTES = 20 * 1024 * 1024
MAX_EXPORT_FILE_COUNT = 2000
MAX_EXPORT_JSON_BYTES = 8 * 1024 * 1024
MAX_EXPORT_ARCHIVE_BYTES = 30 * 1024 * 1024


class AccountExportSerializer(serializers.Serializer):
    password = serializers.CharField(write_only=True, trim_whitespace=False, max_length=256)


def _records(queryset, fields, budget):
    records = []
    for record in queryset.values(*fields).iterator(chunk_size=200):
        budget[0] += len(_json_bytes(record)) + 1
        if budget[0] > MAX_EXPORT_JSON_BYTES:
            raise ValueError("The account data exceeds the current export size limit.")
        records.append(record)
    return records


def _json_bytes(value):
    return json.dumps(value, cls=DjangoJSONEncoder, ensure_ascii=False, indent=2).encode("utf-8")


def _export_payload(user):
    """Explicit field allowlist. Never replace this with unrestricted model introspection."""
    data = {
        "account": {
            "id": user.pk,
            "username": user.get_username(),
            "email": user.email,
            "first_name": getattr(user, "first_name", ""),
            "last_name": getattr(user, "last_name", ""),
            "date_joined": getattr(user, "date_joined", None),
            "last_login": getattr(user, "last_login", None),
            "is_active": user.is_active,
        },
        "records": {},
        "files": [],
    }

    json_budget = [0]
    exports = [
        ("boxes", Box.objects.filter(owner=user), ["id", "workspace_id", "name", "description", "color", "created_at", "updated_at"]),
        ("notes", Note.objects.filter(owner=user), ["id", "box_id", "audio_file_id", "audio_visibility", "title", "content", "created_at", "updated_at"]),
        ("pages", Page.objects.filter(owner=user), ["id", "box_id", "title", "content", "created_at", "updated_at"]),
        ("projects", Project.objects.filter(owner=user), ["id", "workspace_id", "box_id", "name", "description", "team_roles", "status", "priority", "due_date", "created_at", "updated_at"]),
        ("tasks_in_owned_projects", Task.objects.filter(project__owner=user), ["id", "project_id", "parent_id", "title", "description", "status", "priority", "due_date", "position", "created_at", "updated_at"]),
        ("file_folders", FileFolder.objects.filter(owner=user), ["id", "name", "parent_id", "created_at"]),
        ("meeting_rooms", MeetingRoom.objects.filter(owner=user), ["id", "title", "room_name", "created_at", "updated_at"]),
        ("meeting_invitations_created", MeetingInvitation.objects.filter(created_by=user), ["id", "room_id", "created_at", "expires_at", "revoked_at"]),
        ("feedback_submissions", FeedbackSubmission.objects.filter(owner=user), ["id", "category", "title", "message", "status", "created_at", "updated_at"]),
        ("feedback_replies_to_owned_submissions", FeedbackReply.objects.filter(submission__owner=user), ["id", "submission_id", "message", "created_at"]),
        ("student_profile", StudentProfile.objects.filter(owner=user), ["id", "display_name", "school_name", "contact_email", "phone", "portfolio_url", "country_of_residence", "nationality", "education_level", "qualification_name", "overall_grade", "grade_scale", "age", "graduation_year", "fields_of_interest", "preferred_countries", "languages", "skills", "experiences", "achievements", "academic_results", "test_scores", "preferred_study_language", "annual_budget", "currency", "funding_needed", "preferred_start_year", "updated_at"]),
        ("saved_opportunities", SavedOpportunity.objects.filter(user=user), ["id", "opportunity_id", "note", "created_at"]),
        ("applications", Application.objects.filter(user=user), ["id", "opportunity_id", "status", "personal_deadline", "notes", "created_at", "updated_at"]),
        ("student_documents", StudentDocument.objects.filter(user=user), ["id", "application_id", "kind", "title", "content", "created_at", "updated_at"]),
        ("study_courses", Course.objects.filter(owner=user), ["id", "name", "subject", "instructor", "term", "color", "created_at", "updated_at"]),
        ("study_items", StudyItem.objects.filter(owner=user), ["id", "course_id", "title", "item_type", "description", "due_date", "scheduled_at", "estimated_minutes", "status", "priority", "created_at", "updated_at"]),
        ("weekly_study_goals", WeeklyStudyGoal.objects.filter(owner=user), ["id", "week_start", "target_minutes", "created_at", "updated_at"]),
        ("ai_usage_metadata", AIUsageRecord.objects.filter(user=user), ["id", "provider", "model", "request_kind", "input_chars", "output_chars", "created_at"]),
        ("ai_provider_configuration_metadata", ProviderCredential.objects.filter(user=user), ["id", "provider", "default_model", "created_at", "updated_at", "verified_at"]),
        ("activity_events", ActivityEvent.objects.filter(owner=user), ["id", "event_type", "object_type", "object_id", "title", "url", "created_at"]),
        ("workspaces_created", Workspace.objects.filter(created_by=user), ["id", "name", "description", "members_can_manage_tasks", "created_at", "updated_at"]),
        ("workspace_memberships", WorkspaceMembership.objects.filter(user=user), ["id", "workspace_id", "role", "joined_at"]),
        ("workspace_invitations_created", WorkspaceInvitation.objects.filter(created_by=user), ["id", "workspace_id", "expires_at", "accepted_at", "revoked_at", "created_at"]),
        ("studio_boards", StudioBoard.objects.filter(owner=user), ["id", "workspace_id", "title", "content", "version", "slides", "created_at", "updated_at"]),
        ("design_documents", DesignDocument.objects.filter(owner=user), ["id", "workspace_id", "title", "format", "width", "height", "pages", "version", "created_at", "updated_at"]),
        ("ideas_authored", Idea.objects.filter(author=user), ["id", "workspace_id", "title", "description", "status", "decision_note", "decision_at", "linked_task_id", "created_at", "updated_at"]),
        ("idea_comments_authored", IdeaComment.objects.filter(author=user), ["id", "idea_id", "body", "created_at"]),
        ("announcement_preferences", AnnouncementPreference.objects.filter(owner=user), ["id", "product_updates_opt_in", "opted_in_at", "verified_email", "email_verified_at", "updated_at"]),
    ]
    for name, queryset, fields in exports:
        data["records"][name] = _records(queryset, fields, json_budget)

    # Only the explicit legal-consent preference is included. Arbitrary JSON
    # preferences may contain secrets and are deliberately excluded.
    consent = []
    for preference in UserPreference.objects.filter(owner=user, key="legal-consent").values("value", "updated_at"):
        value = preference["value"] if isinstance(preference["value"], dict) else {}
        consent.append({
            "key": "legal-consent",
            "value": {
                key: value[key]
                for key in ("terms_version", "privacy_version", "accepted_at", "source")
                if key in value
            },
            "updated_at": preference["updated_at"],
        })
    data["records"]["legal_consent"] = consent
    json_budget[0] += len(_json_bytes(data["records"]["legal_consent"]))
    if json_budget[0] > MAX_EXPORT_JSON_BYTES:
        raise ValueError("The account data exceeds the current export size limit.")

    asset_queryset = FileAsset.objects.filter(owner=user)
    if asset_queryset.count() > MAX_EXPORT_FILE_COUNT:
        raise ValueError("The number of files attached to this account exceeds the current export limit.")
    total_file_bytes = asset_queryset.aggregate(total=Sum("size"))["total"] or 0
    if total_file_bytes > MAX_EXPORT_FILE_BYTES:
        raise ValueError("The files attached to this account exceed the current export size limit.")

    files = []
    actual_file_bytes = 0
    assets = asset_queryset.only(
        "id", "original_name", "content_type", "size", "data", "folder_id", "box_id", "project_id", "created_at"
    ).order_by("id").iterator(chunk_size=20)
    for asset in assets:
        # A basename prevents untrusted uploaded names from creating ZIP paths.
        basename = PurePosixPath((asset.original_name or "file").replace("\\", "/")).name
        safe_name = "".join(char for char in basename if char.isalnum() or char in " ._-")[:180].strip(" .") or "file"
        archive_path = f"files/{asset.pk}-{safe_name}"
        file_content = bytes(asset.data or b"")
        actual_file_bytes += len(file_content)
        if actual_file_bytes > MAX_EXPORT_FILE_BYTES:
            raise ValueError("The files attached to this account exceed the current export size limit.")
        files.append((archive_path, file_content))
        file_record = {
            "id": asset.pk,
            "original_name": asset.original_name,
            "content_type": asset.content_type,
            "size": asset.size,
            "folder_id": asset.folder_id,
            "box_id": asset.box_id,
            "project_id": asset.project_id,
            "created_at": asset.created_at,
            "archive_path": archive_path,
        }
        json_budget[0] += len(_json_bytes(file_record))
        if json_budget[0] > MAX_EXPORT_JSON_BYTES:
            raise ValueError("The account data exceeds the current export size limit.")
        data["files"].append(file_record)
    return data, files


class AccountDataExportView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "account_export"

    def post(self, request):
        serializer = AccountExportSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        if not request.user.check_password(serializer.validated_data["password"]):
            return Response(
                {"detail": "Le mot de passe est incorrect. Aucune donnée n'a été exportée."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            payload, files = _export_payload(request.user)
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE)

        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_DEFLATED) as archive:
            archive.writestr("account-data.json", _json_bytes(payload))
            archive.writestr(
                "README.txt",
                "Campus Flow account data export\n"
                "Generated at: " + timezone.now().isoformat() + "\n"
                "This archive contains records owned or authored by this account. "
                "It does not include other users' private records, passwords, session tokens, "
                "AI provider API keys, or invitation token digests.\n"
                "Shared records may remain visible to Workspace members after export. "
                "Exporting does not delete or change any account data.\n",
            )
            for archive_path, content in files:
                archive.writestr(archive_path, content)

        archive_bytes = buffer.getvalue()
        if len(archive_bytes) > MAX_EXPORT_ARCHIVE_BYTES:
            return Response(
                {"detail": "The generated archive exceeds the current export size limit. Contact support for assistance."},
                status=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            )

        response = HttpResponse(archive_bytes, content_type="application/zip")
        response["Content-Disposition"] = 'attachment; filename="campus-flow-account-export.zip"'
        response["Cache-Control"] = "no-store, private"
        response["Pragma"] = "no-cache"
        response["X-Content-Type-Options"] = "nosniff"
        return response
