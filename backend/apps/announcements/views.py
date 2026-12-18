from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import AnnouncementPreference, ReleaseAnnouncement


def serialize(item):
    return {
        "id": item.pk,
        "subject": item.subject,
        "message": item.message,
        "release_date": item.release_date.isoformat() if item.release_date else None,
        "status": item.status,
        "created_at": item.created_at.isoformat(),
        "updated_at": item.updated_at.isoformat(),
    }


def validate_payload(data):
    if not isinstance(data, dict):
        return None, "Announcement must be sent as a JSON object."
    subject = data.get("subject", "")
    message = data.get("message", "")
    release_date = data.get("release_date")
    if not isinstance(subject, str) or not subject.strip() or len(subject.strip()) > 180:
        return None, "Subject must contain between 1 and 180 characters."
    if not isinstance(message, str) or not message.strip() or len(message.strip()) > 12000:
        return None, "Message must contain between 1 and 12000 characters."
    if release_date is not None:
        if not isinstance(release_date, str):
            return None, "Release date must use YYYY-MM-DD format."
        from datetime import date
        try:
            release_date = date.fromisoformat(release_date)
        except ValueError:
            return None, "Release date must use YYYY-MM-DD format."
    return {"subject": subject.strip(), "message": message.strip(), "release_date": release_date}, None


class AnnouncementPreferenceView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        preference = AnnouncementPreference.objects.filter(owner=request.user).first()
        return Response({
            "email": request.user.email,
            "product_updates_opt_in": preference.product_updates_opt_in if preference else False,
            "opted_in_at": preference.opted_in_at.isoformat() if preference and preference.opted_in_at else None,
            "email_verified": False,
            "verification_status": "not_implemented",
            "delivery_available": False,
            "delivery_block_reason": "Email verification and the email delivery service are not configured yet.",
        })

    def put(self, request):
        if not isinstance(request.data, dict) or not isinstance(request.data.get("product_updates_opt_in"), bool):
            return Response({"detail": "product_updates_opt_in must be a boolean."}, status=400)
        enabled = request.data["product_updates_opt_in"]
        preference, _ = AnnouncementPreference.objects.get_or_create(owner=request.user)
        preference.product_updates_opt_in = enabled
        preference.opted_in_at = timezone.now() if enabled else None
        preference.save(update_fields=["product_updates_opt_in", "opted_in_at", "updated_at"])
        return Response({
            "email": request.user.email,
            "product_updates_opt_in": preference.product_updates_opt_in,
            "opted_in_at": preference.opted_in_at.isoformat() if preference.opted_in_at else None,
            "email_verified": False,
            "verification_status": "not_implemented",
            "delivery_available": False,
            "delivery_block_reason": "Email verification and the email delivery service are not configured yet.",
        })


class AnnouncementCollectionView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        items = ReleaseAnnouncement.objects.select_related("created_by")[:100]
        opted_in_count = AnnouncementPreference.objects.filter(product_updates_opt_in=True).count()
        return Response({
            "results": [serialize(item) for item in items],
            "delivery_enabled": False,
            "delivery_block_reason": "Email delivery is not configured. Verified addresses and explicit product-update opt-in are also required before sending.",
            "opted_in_count": opted_in_count,
            "verified_recipient_count": 0,
        })

    def post(self, request):
        values, error = validate_payload(request.data)
        if error:
            return Response({"detail": error}, status=400)
        item = ReleaseAnnouncement.objects.create(created_by=request.user, **values)
        return Response(serialize(item), status=201)


class AnnouncementDetailView(APIView):
    permission_classes = [IsAdminUser]

    def patch(self, request, pk):
        item = get_object_or_404(ReleaseAnnouncement, pk=pk)
        if item.status != ReleaseAnnouncement.STATUS_DRAFT:
            return Response({"detail": "Only draft announcements can be edited."}, status=409)
        values, error = validate_payload(request.data)
        if error:
            return Response({"detail": error}, status=400)
        for field, value in values.items():
            setattr(item, field, value)
        item.save(update_fields=[*values.keys(), "updated_at"])
        return Response(serialize(item))
