from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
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

    def preference_payload(self, request, preference):
        current_email = (request.user.email or "").strip().lower()
        verified = bool(
            preference
            and current_email
            and preference.verified_email.lower() == current_email
            and preference.email_verified_at
        )
        pending = bool(preference and preference.verification_nonce)
        return {
            "email": request.user.email,
            "product_updates_opt_in": preference.product_updates_opt_in if preference else False,
            "opted_in_at": preference.opted_in_at.isoformat() if preference and preference.opted_in_at else None,
            "email_verified": verified,
            "verification_status": "verified" if verified else ("pending" if pending else "unverified"),
            "verification_sent_at": preference.verification_sent_at.isoformat() if preference and preference.verification_sent_at else None,
            "delivery_available": False,
            "delivery_block_reason": "Bulk email delivery remains disabled until an email delivery service is configured and sending is explicitly enabled.",
        }

    def get(self, request):
        preference = AnnouncementPreference.objects.filter(owner=request.user).first()
        return Response(self.preference_payload(request, preference))

    def put(self, request):
        if not isinstance(request.data, dict) or not isinstance(request.data.get("product_updates_opt_in"), bool):
            return Response({"detail": "product_updates_opt_in must be a boolean."}, status=400)
        enabled = request.data["product_updates_opt_in"]
        preference, _ = AnnouncementPreference.objects.get_or_create(owner=request.user)
        preference.product_updates_opt_in = enabled
        preference.opted_in_at = timezone.now() if enabled else None
        preference.save(update_fields=["product_updates_opt_in", "opted_in_at", "updated_at"])
        return Response(self.preference_payload(request, preference))


class RequestAnnouncementEmailVerificationView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "announcement_verification"

    def post(self, request):
        from django.conf import settings
        from django.core.mail import send_mail
        from django.core.signing import dumps
        from django.utils.crypto import get_random_string
        from urllib.parse import urlencode

        email = (request.user.email or "").strip().lower()
        if not email:
            return Response({"detail": "Add an email address to your account before requesting verification."}, status=400)
        frontend_url = getattr(settings, "FRONTEND_URL", "").rstrip("/")
        if not all([settings.EMAIL_HOST, settings.EMAIL_PORT, settings.EMAIL_HOST_USER, settings.EMAIL_HOST_PASSWORD, settings.DEFAULT_FROM_EMAIL, frontend_url]):
            return Response({
                "detail": "Email verification is temporarily unavailable because the email service or FRONTEND_URL is not configured."
            }, status=503)

        preference, _ = AnnouncementPreference.objects.get_or_create(owner=request.user)
        nonce = get_random_string(48)
        token = dumps(
            {"user_id": request.user.pk, "email": email, "nonce": nonce},
            salt="workspace.announcement-email-verification",
        )
        verification_url = f"{frontend_url}/verify-email?{urlencode({'token': token})}"
        try:
            sent = send_mail(
                "Verify your Workspace email address",
                "Use the link below to verify your email address. This link expires in 24 hours and can only be used once.\n\n"
                f"{verification_url}\n\nIf you did not request this, you can ignore this email.",
                settings.DEFAULT_FROM_EMAIL,
                [email],
                fail_silently=False,
            )
        except Exception:
            return Response({"detail": "The verification email could not be sent. Please try again later."}, status=503)
        if sent != 1:
            return Response({"detail": "The verification email could not be sent. Please try again later."}, status=503)

        preference.verification_nonce = nonce
        preference.verification_sent_at = timezone.now()
        preference.save(update_fields=["verification_nonce", "verification_sent_at", "updated_at"])
        return Response({"detail": "Verification email sent. The link expires in 24 hours."})


class VerifyAnnouncementEmailView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        from django.core import signing
        from django.contrib.auth import get_user_model

        if not isinstance(request.data, dict) or not isinstance(request.data.get("token"), str):
            return Response({"detail": "A verification token is required."}, status=400)
        try:
            payload = signing.loads(
                request.data["token"],
                salt="workspace.announcement-email-verification",
                max_age=24 * 60 * 60,
            )
        except signing.SignatureExpired:
            return Response({"detail": "This verification link has expired. Request a new one."}, status=410)
        except signing.BadSignature:
            return Response({"detail": "This verification link is invalid."}, status=400)

        User = get_user_model()
        user = User.objects.filter(pk=payload.get("user_id")).first()
        if not user:
            return Response({"detail": "This verification link is invalid."}, status=400)
        current_email = (user.email or "").strip().lower()
        preference = AnnouncementPreference.objects.filter(owner=user).first()
        if (
            not preference
            or not current_email
            or payload.get("email") != current_email
            or not payload.get("nonce")
            or preference.verification_nonce != payload.get("nonce")
        ):
            return Response({"detail": "This verification link is invalid or has already been used."}, status=400)

        preference.verified_email = current_email
        preference.email_verified_at = timezone.now()
        preference.verification_nonce = ""
        preference.save(update_fields=["verified_email", "email_verified_at", "verification_nonce", "updated_at"])
        return Response({"detail": "Your email address has been verified."})


class AnnouncementCollectionView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        items = ReleaseAnnouncement.objects.select_related("created_by")[:100]
        opted_in_preferences = AnnouncementPreference.objects.filter(product_updates_opt_in=True).select_related("owner")
        opted_in_count = opted_in_preferences.count()
        verified_recipient_count = sum(1 for preference in opted_in_preferences if preference.email_verified_at and preference.verified_email and preference.verified_email.lower() == (preference.owner.email or "").strip().lower())
        return Response({
            "results": [serialize(item) for item in items],
            "delivery_enabled": False,
            "delivery_block_reason": "Email delivery is not configured. Verified addresses and explicit product-update opt-in are also required before sending.",
            "opted_in_count": opted_in_count,
            "verified_recipient_count": verified_recipient_count,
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
