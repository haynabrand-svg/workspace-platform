from django.db.models.functions import Substr
from django.http import JsonResponse
from django.views.decorators.http import require_GET
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.boxes.models import Box
from apps.notes.models import Note
from apps.pages.models import Page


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

        return Response(
            {
                "counts": {
                    "boxes": Box.objects.filter(owner=user).count(),
                    "notes": Note.objects.filter(owner=user).count(),
                    "pages": Page.objects.filter(owner=user).count(),
                },
                "boxes": boxes,
                "notes": format_items(notes),
                "pages": format_items(pages),
            }
        )
