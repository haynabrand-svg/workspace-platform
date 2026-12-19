from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .models import FeedbackReply, FeedbackSubmission


def serialize_reply(reply):
    return {
        "id": reply.pk,
        "message": reply.message,
        "sender": reply.sender.get_username(),
        "is_staff": reply.sender.is_staff,
        "created_at": reply.created_at.isoformat(),
    }


def serialize(item, include_author=False):
    payload = {
        "id": item.pk,
        "category": item.category,
        "category_label": item.get_category_display(),
        "title": item.title,
        "message": item.message,
        "status": item.status,
        "status_label": item.get_status_display(),
        "created_at": item.created_at.isoformat(),
        "updated_at": item.updated_at.isoformat(),
        "replies": [serialize_reply(reply) for reply in item.replies.select_related("sender").all()],
    }
    if include_author:
        payload["submitted_by"] = item.owner.get_username()
    return payload


class FeedbackSubmissionView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_scope = "feedback_create"

    def get_throttles(self):
        return [ScopedRateThrottle()] if self.request.method == "POST" else []

    def get(self, request):
        queryset = FeedbackSubmission.objects.select_related("owner").prefetch_related("replies__sender")
        if not request.user.is_staff:
            queryset = queryset.filter(owner=request.user)
        return Response({
            "is_staff": request.user.is_staff,
            "results": [serialize(item, include_author=request.user.is_staff) for item in queryset[:100]],
        })

    def post(self, request):
        if not isinstance(request.data, dict):
            return Response({"detail": "Feedback must be sent as a JSON object."}, status=400)
        raw_category = request.data.get("category", "")
        category = raw_category if isinstance(raw_category, str) else ""
        title = request.data.get("title", "") if isinstance(request.data.get("title", ""), str) else ""
        message = request.data.get("message", "") if isinstance(request.data.get("message", ""), str) else ""
        title, message = title.strip(), message.strip()
        allowed_categories = {choice[0] for choice in FeedbackSubmission.CATEGORY_CHOICES}
        if category not in allowed_categories:
            return Response({"detail": "Choose a valid feedback category."}, status=400)
        if not title or len(title) > 140:
            return Response({"detail": "Title must contain between 1 and 140 characters."}, status=400)
        if not message or len(message) > 5000:
            return Response({"detail": "Message must contain between 1 and 5000 characters."}, status=400)
        item = FeedbackSubmission.objects.create(owner=request.user, category=category, title=title, message=message)
        return Response(serialize(item), status=201)


class FeedbackDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get_object(self, request, pk):
        item = get_object_or_404(FeedbackSubmission.objects.select_related("owner").prefetch_related("replies__sender"), pk=pk)
        if not request.user.is_staff and item.owner_id != request.user.id:
            from rest_framework.exceptions import NotFound
            raise NotFound()
        return item

    def patch(self, request, pk):
        if not request.user.is_staff:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Only authorized staff can update feedback status.")
        item = self.get_object(request, pk)
        status = request.data.get("status") if isinstance(request.data, dict) else None
        allowed = {choice[0] for choice in FeedbackSubmission.STATUS_CHOICES}
        if status not in allowed:
            return Response({"detail": "Choose a valid feedback status."}, status=400)
        item.status = status
        item.updated_at = timezone.now()
        item.save(update_fields=["status", "updated_at"])
        return Response(serialize(item, include_author=True))

    def post(self, request, pk):
        item = self.get_object(request, pk)
        message = request.data.get("message", "") if isinstance(request.data, dict) else ""
        if not isinstance(message, str) or not message.strip() or len(message.strip()) > 5000:
            return Response({"detail": "Reply must contain between 1 and 5000 characters."}, status=400)
        if not request.user.is_staff:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Only authorized staff can reply to feedback.")
        FeedbackReply.objects.create(submission=item, sender=request.user, message=message.strip())
        if item.status == "new":
            item.status = "in_review"
        item.save(update_fields=["status", "updated_at"])
        item.refresh_from_db()
        return Response(serialize(item, include_author=True), status=201)
