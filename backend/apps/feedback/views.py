from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .models import FeedbackSubmission


class FeedbackSubmissionView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_scope = "feedback_create"

    def get_throttles(self):
        return [ScopedRateThrottle()] if self.request.method == "POST" else []

    @staticmethod
    def serialize(item):
        return {
            "id": item.pk,
            "category": item.category,
            "category_label": item.get_category_display(),
            "title": item.title,
            "message": item.message,
            "status": item.status,
            "status_label": item.get_status_display(),
            "created_at": item.created_at.isoformat(),
            "updated_at": item.updated_at.isoformat(),
        }

    def get(self, request):
        queryset = FeedbackSubmission.objects.select_related("owner")
        if not request.user.is_staff:
            queryset = queryset.filter(owner=request.user)
        return Response({"results": [
            {**self.serialize(item), "submitted_by": item.owner.get_username() if request.user.is_staff else None}
            for item in queryset[:100]
        ]})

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
        item = FeedbackSubmission.objects.create(
            owner=request.user,
            category=category,
            title=title,
            message=message,
        )
        return Response(self.serialize(item), status=201)
