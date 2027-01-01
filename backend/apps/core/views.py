import json

from django.db.models import Q
from django.db.models.functions import Substr
from django.http import JsonResponse
from django.views.decorators.http import require_GET
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.boxes.models import Box
from apps.files.models import FileAsset, FileFolder
from apps.notes.models import Note
from apps.pages.models import Page
from apps.projects.models import Project, Task
from apps.study.models import StudyItem
from apps.workspaces.models import WorkspaceMembership

from .models import ActivityEvent, UserPreference


@require_GET
def health_check(request):
    return JsonResponse({"status": "ok", "service": "workspace-platform-api"})


class OverviewView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        boxes = list(
            Box.objects.filter(owner=user)
            .order_by("-updated_at", "-created_at")
            .values("id", "name", "description", "color", "updated_at")[:3]
        )
        notes = list(
            Note.objects.filter(owner=user)
            .order_by("-updated_at", "-created_at")
            .annotate(preview=Substr("content", 1, 180))
            .values("id", "box_id", "title", "preview", "updated_at")[:4]
        )
        pages = list(
            Page.objects.filter(owner=user)
            .order_by("-updated_at", "-created_at")
            .annotate(preview=Substr("content", 1, 180))
            .values("id", "box_id", "title", "preview", "updated_at")[:4]
        )

        def format_items(items):
            return [
                {
                    "id": item["id"],
                    "box": item["box_id"],
                    "title": item["title"],
                    "content": item["preview"] or "",
                    "updated_at": item["updated_at"],
                }
                for item in items
            ]

        shared_workspace_ids = WorkspaceMembership.objects.filter(user=user).values_list("workspace_id", flat=True)
        projects = Project.objects.filter(
            Q(owner=user, workspace__isnull=True) | Q(workspace_id__in=shared_workspace_ids)
        ).distinct()
        tasks = Task.objects.filter(
            Q(project__owner=user, project__workspace__isnull=True) | Q(project__workspace_id__in=shared_workspace_ids)
        ).distinct()
        task_total = tasks.count()
        task_done = tasks.filter(status="done").count()
        task_in_progress = tasks.filter(status="in_progress").count()
        from datetime import timedelta
        from django.utils import timezone
        today = timezone.localdate()
        task_overdue = tasks.exclude(status="done").filter(due_date__lt=today).count()
        deadline_alerts = []
        task_deadlines = tasks.exclude(status="done").filter(due_date__isnull=False)
        due_tasks = list(task_deadlines.filter(due_date__lt=today).select_related("project", "assignee").order_by("-due_date")[:5])
        due_tasks += list(task_deadlines.filter(due_date__gte=today, due_date__lte=today + timedelta(days=7)).select_related("project", "assignee").order_by("due_date")[:10])
        for task in due_tasks:
            deadline_alerts.append({"type":"task","id":task.id,"title":task.title,"project_id":task.project_id,"project_name":task.project.name,"due_date":task.due_date.isoformat(),"status":task.status,"assignee":task.assignee.get_username() if task.assignee else "Unassigned","is_overdue":task.due_date < today})
        project_deadlines = projects.exclude(status="completed").filter(due_date__isnull=False)
        due_projects = list(project_deadlines.filter(due_date__lt=today).order_by("-due_date")[:3])
        due_projects += list(project_deadlines.filter(due_date__gte=today, due_date__lte=today + timedelta(days=7)).order_by("due_date")[:5])
        for project in due_projects:
            deadline_alerts.append({"type":"project","id":project.id,"title":project.name,"project_id":project.id,"project_name":project.name,"due_date":project.due_date.isoformat(),"status":project.status,"assignee":"","is_overdue":project.due_date < today})
        academic_deadlines = StudyItem.objects.filter(owner=user).exclude(status="done").filter(
            Q(due_date__lt=today) | Q(due_date__range=(today, today + timedelta(days=7))) |
            Q(scheduled_at__date__lt=today) | Q(scheduled_at__date__range=(today, today + timedelta(days=7)))
        ).select_related("course").order_by("due_date", "scheduled_at")[:10]
        for item in academic_deadlines:
            due = item.due_date or (item.scheduled_at.date() if item.scheduled_at else None)
            if due:
                deadline_alerts.append({"type":"academic","id":item.id,"title":item.title,"project_id":None,"project_name":item.course.name if item.course else "School Life","due_date":due.isoformat(),"status":item.status,"assignee":"You","is_overdue":due < today})
        deadline_alerts.sort(key=lambda item:item["due_date"])

        activity = list(
            ActivityEvent.objects.filter(owner=user)
            .order_by("-created_at", "-id")
            .values("id", "event_type", "object_type", "title", "url", "created_at")[:12]
        )
        for event in activity:
            event["created_at"] = event["created_at"].isoformat()

        return Response(
            {
                "counts": {
                    "boxes": Box.objects.filter(owner=user).count(),
                    "notes": Note.objects.filter(owner=user).count(),
                    "pages": Page.objects.filter(owner=user).count(),
                    "projects": projects.count(),
                    "tasks": task_total,
                    "tasks_done": task_done,
                    "tasks_in_progress": task_in_progress,
                    "tasks_overdue": task_overdue,
                    "deadlines_due_soon": sum(1 for item in deadline_alerts if not item["is_overdue"]),
                    "task_completion_percent": round((task_done / task_total) * 100) if task_total else 0,
                },
                "boxes": boxes,
                "notes": format_items(notes),
                "pages": format_items(pages),
                "activity": activity,
                "deadline_alerts": deadline_alerts,
                "is_staff": bool(user.is_staff),
            }
        )


class GlobalSearchView(APIView):
    permission_classes = [IsAuthenticated]
    allowed_types = {"box", "project", "task", "page", "note", "file", "folder"}

    def get(self, request):
        query = request.query_params.get("q", "").strip()
        selected_type = request.query_params.get("type", "all")
        if selected_type != "all" and selected_type not in self.allowed_types:
            return Response({"detail": "Unknown search type."}, status=400)
        if len(query) < 2:
            return Response({"query": query, "results": [], "count": 0})

        user = request.user
        results = []

        def add(kind, items, title_field, subtitle, url_for, date_field="updated_at"):
            for item in items:
                title = getattr(item, title_field)
                results.append({
                    "id": item.pk,
                    "type": kind,
                    "title": title,
                    "subtitle": subtitle(item),
                    "url": url_for(item),
                    "updated_at": getattr(item, date_field, None),
                })

        def enabled(kind):
            return selected_type in ("all", kind)

        if enabled("box"):
            items = Box.objects.filter(owner=user).filter(
                Q(name__icontains=query) | Q(description__icontains=query)
            ).order_by("-updated_at")[:20]
            add("box", items, "name", lambda x: x.description or "Box", lambda x: f"/boxes/{x.pk}")
        shared_workspace_ids = WorkspaceMembership.objects.filter(user=user).values_list("workspace_id", flat=True)
        if enabled("project"):
            items = Project.objects.filter(
                Q(owner=user, workspace__isnull=True) | Q(workspace_id__in=shared_workspace_ids)
            ).filter(
                Q(name__icontains=query) | Q(description__icontains=query)
            ).order_by("-updated_at")[:20]
            add("project", items, "name", lambda x: f"Project · {x.get_status_display()}", lambda x: f"/projects?project={x.pk}")
        if enabled("task"):
            items = Task.objects.filter(
                Q(project__owner=user, project__workspace__isnull=True) | Q(project__workspace_id__in=shared_workspace_ids)
            ).filter(
                Q(title__icontains=query) | Q(description__icontains=query)
            ).select_related("project").order_by("-updated_at")[:20]
            add("task", items, "title", lambda x: f"Task · {x.project.name}", lambda x: f"/projects?project={x.project_id}&task={x.pk}")
        if enabled("page"):
            items = Page.objects.filter(owner=user).filter(
                Q(title__icontains=query) | Q(content__icontains=query)
            ).order_by("-updated_at")[:20]
            add("page", items, "title", lambda x: "Page", lambda x: f"/pages?item={x.pk}")
        if enabled("note"):
            items = Note.objects.filter(owner=user).filter(
                Q(title__icontains=query) | Q(content__icontains=query)
            ).order_by("-updated_at")[:20]
            add("note", items, "title", lambda x: "Note", lambda x: f"/notes?item={x.pk}")
        if enabled("file"):
            items = FileAsset.objects.filter(owner=user).filter(
                original_name__icontains=query
            ).defer("data").order_by("-created_at")[:20]
            add("file", items, "original_name", lambda x: f"File · {x.size} bytes", lambda x: f"/files?folder={x.folder_id or 'root'}&file={x.pk}", "created_at")
        if enabled("folder"):
            items = FileFolder.objects.filter(owner=user, name__icontains=query).order_by("name")[:20]
            add("folder", items, "name", lambda x: "Folder", lambda x: f"/files?folder={x.pk}", "created_at")

        results.sort(key=lambda item: item["updated_at"] or "", reverse=True)
        results = results[:60]
        for item in results:
            if item["updated_at"] is not None:
                item["updated_at"] = item["updated_at"].isoformat()
        return Response({"query": query, "results": results, "count": len(results)})


class UserPreferenceView(APIView):
    permission_classes = [IsAuthenticated]
    allowed_keys = {
        "overview-layout",
        "boxes-layout",
        "files-layout",
        "notes-layout",
        "pages-layout",
        "projects-layout",
        "page-themes",
        "focus-mode",
        "profile-onboarding",
        "language",
        "notification-center",
    }
    max_payload_bytes = 32 * 1024

    def get(self, request, key):
        if key not in self.allowed_keys:
            return Response({"detail": "Unknown preference key."}, status=404)
        preference = UserPreference.objects.filter(owner=request.user, key=key).first()
        return Response({
            "key": key,
            "value": preference.value if preference else None,
            "updated_at": preference.updated_at.isoformat() if preference else None,
        })

    def put(self, request, key):
        if key not in self.allowed_keys:
            return Response({"detail": "Unknown preference key."}, status=404)
        value = request.data.get("value") if isinstance(request.data, dict) else None
        if not isinstance(value, dict):
            return Response({"detail": "Preference value must be a JSON object."}, status=400)
        try:
            payload_size = len(json.dumps(value, ensure_ascii=False).encode("utf-8"))
        except (TypeError, ValueError):
            return Response({"detail": "Preference value must be valid JSON."}, status=400)
        if payload_size > self.max_payload_bytes:
            return Response({"detail": "Preference value is too large."}, status=413)
        preference, _ = UserPreference.objects.update_or_create(
            owner=request.user,
            key=key,
            defaults={"value": value},
        )
        return Response({
            "key": key,
            "value": preference.value,
            "updated_at": preference.updated_at.isoformat(),
        })


class CampusFlowAdminOverviewView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        from datetime import timedelta
        from django.contrib.auth import get_user_model
        from django.db.models import Count
        from django.db.models.functions import TruncDate
        from django.utils import timezone
        from apps.feedback.models import FeedbackSubmission

        if not request.user.is_staff:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("CampusFlow administration is restricted to authorised staff.")

        User = get_user_model()
        now = timezone.now()
        today = timezone.localdate()
        week_ago = now - timedelta(days=7)
        month_ago = now - timedelta(days=30)
        users = User.objects.all()
        registrations = list(
            users.filter(date_joined__date__gte=today - timedelta(days=13))
            .annotate(day=TruncDate("date_joined"))
            .values("day").annotate(count=Count("id")).order_by("day")
        )
        registration_days = {item["day"].isoformat(): item["count"] for item in registrations}
        registration_trend = [
            {"date": (today - timedelta(days=13 - offset)).isoformat(),
             "count": registration_days.get((today - timedelta(days=13 - offset)).isoformat(), 0)}
            for offset in range(14)
        ]
        feedback = FeedbackSubmission.objects.all()
        return Response({
            "generated_at": now.isoformat(),
            "staff_accounts": list(users.filter(is_staff=True).values("id", "username", "email", "is_superuser", "last_login").order_by("username")),
            "users": {
                "total": users.count(),
                "active_7_days": users.filter(last_login__gte=week_ago).count(),
                "active_30_days": users.filter(last_login__gte=month_ago).count(),
                "new_7_days": users.filter(date_joined__gte=week_ago).count(),
                "new_30_days": users.filter(date_joined__gte=month_ago).count(),
                "registration_trend_14_days": registration_trend,
            },
            "feedback": {
                "total": feedback.count(),
                "new": feedback.filter(status="new").count(),
                "in_review": feedback.filter(status="in_review").count(),
                "resolved": feedback.filter(status="resolved").count(),
                "by_category": list(feedback.values("category").annotate(count=Count("id")).order_by("category")),
            },
            "activity": {
                "events_7_days": ActivityEvent.objects.filter(created_at__gte=week_ago).count(),
                "events_30_days": ActivityEvent.objects.filter(created_at__gte=month_ago).count(),
                "by_module_30_days": list(
                    ActivityEvent.objects.filter(created_at__gte=month_ago)
                    .values("object_type").annotate(count=Count("id")).order_by("-count")[:8]
                ),
            },
            "forecast": {
                "available": False,
                "reason": "Reliable forecasts require a longer, consistent history of usage data. Current figures are descriptive, not predictive.",
            },
        })
