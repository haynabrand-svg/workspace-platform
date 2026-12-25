"""Non-destructive account-closure impact preview.

This endpoint deliberately does not delete, transfer, anonymize or modify data.
It exposes only counts for records linked to the authenticated account.
"""
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from apps.ai.models import ProviderCredential, AIUsageRecord
from apps.announcements.models import ReleaseAnnouncement
from apps.boxes.models import Box
from apps.feedback.models import FeedbackReply, FeedbackSubmission
from apps.files.models import FileAsset, FileFolder
from apps.ideas.models import Idea, IdeaComment
from apps.journey.models import Application, SavedOpportunity, StudentDocument, StudentProfile
from apps.meetings.models import MeetingRoom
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


class AccountClosureImpactView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "account_lifecycle"

    def get(self, request):
        user = request.user
        shared_boxes = Box.objects.filter(owner=user, workspace__isnull=False)
        shared_projects = Project.objects.filter(owner=user, workspace__isnull=False)
        shared_notes = Note.objects.filter(owner=user, box__workspace__isnull=False)
        shared_pages = Page.objects.filter(owner=user, box__workspace__isnull=False)
        shared_files = FileAsset.objects.filter(owner=user).filter(
            __import__("django.db.models", fromlist=["Q"]).Q(box__workspace__isnull=False)
            | __import__("django.db.models", fromlist=["Q"]).Q(project__workspace__isnull=False)
        )

        protected = {
            "workspaces_created": Workspace.objects.filter(created_by=user).count(),
            "invitations_created": WorkspaceInvitation.objects.filter(created_by=user).count(),
            "feedback_replies_authored": FeedbackReply.objects.filter(sender=user).count(),
            "release_announcements_created": ReleaseAnnouncement.objects.filter(created_by=user).count(),
        }
        protected_total = sum(protected.values())

        personal = {
            "boxes": Box.objects.filter(owner=user, workspace__isnull=True).count(),
            "notes": Note.objects.filter(owner=user, box__workspace__isnull=True).count(),
            "pages": Page.objects.filter(owner=user, box__workspace__isnull=True).count(),
            "projects": Project.objects.filter(owner=user, workspace__isnull=True).count(),
            "tasks_in_owned_projects": Task.objects.filter(project__owner=user).count(),
            "file_folders": FileFolder.objects.filter(owner=user).count(),
            "files": FileAsset.objects.filter(owner=user, box__workspace__isnull=True, project__workspace__isnull=True).count(),
            "study_courses": Course.objects.filter(owner=user).count(),
            "study_items": StudyItem.objects.filter(owner=user).count(),
            "weekly_study_goals": WeeklyStudyGoal.objects.filter(owner=user).count(),
            "student_profiles": StudentProfile.objects.filter(owner=user).count(),
            "saved_opportunities": SavedOpportunity.objects.filter(user=user).count(),
            "applications": Application.objects.filter(user=user).count(),
            "student_documents": StudentDocument.objects.filter(user=user).count(),
            "feedback_submissions": FeedbackSubmission.objects.filter(owner=user).count(),
            "meeting_rooms": MeetingRoom.objects.filter(owner=user).count(),
            "ai_provider_credentials": ProviderCredential.objects.filter(user=user).count(),
            "ai_usage_records": AIUsageRecord.objects.filter(user=user).count(),
            "ideas_authored": Idea.objects.filter(author=user).count(),
            "idea_comments_authored": IdeaComment.objects.filter(author=user).count(),
        }
        shared = {
            "workspace_memberships": WorkspaceMembership.objects.filter(user=user).count(),
            "shared_boxes_owned": shared_boxes.count(),
            "shared_projects_owned": shared_projects.count(),
            "shared_notes_authored": shared_notes.count(),
            "shared_pages_authored": shared_pages.count(),
            "shared_files_owned": shared_files.count(),
            "studio_boards_owned": StudioBoard.objects.filter(owner=user, workspace__isnull=False).count(),
            "design_documents_owned": DesignDocument.objects.filter(owner=user, workspace__isnull=False).count(),
            "ideas_authored_in_workspaces": Idea.objects.filter(author=user).count(),
        }
        return Response({
            "status": "preview_only",
            "closure_available": False,
            "message": "Cette analyse est informative. Aucun contenu ne sera supprimé, transféré ou anonymisé.",
            "personal_record_counts": personal,
            "shared_content_counts": shared,
            "protected_relationship_counts": protected,
            "protected_relationship_total": protected_total,
            "required_before_closure": [
                "Transfer or preserve workspaces created by this account.",
                "Resolve invitations and staff-authored feedback/announcements.",
                "Agree how shared content and files are retained or transferred.",
                "Approve retention, legal holds and backup deletion behavior.",
                "Complete a verified export and a destructive test in an isolated environment.",
            ],
        })
