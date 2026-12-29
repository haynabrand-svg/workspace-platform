import logging

from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator
from django.db import transaction
from django.core.mail import send_mail
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework import status
from rest_framework.generics import CreateAPIView
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView

from .account_export import AccountDataExportView
from .account_lifecycle import AccountClosureImpactView

from .serializers import (
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    RegistrationSerializer,
)

logger = logging.getLogger(__name__)
User = get_user_model()


class RegistrationView(CreateAPIView):
    serializer_class = RegistrationSerializer
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth_register"


class LoginView(TokenObtainPairView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth_login"


class PasswordResetRequestView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "password_reset_request"

    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"].strip()

        # Keep the response identical for known and unknown addresses.
        user = User.objects.filter(email__iexact=email, is_active=True).first()
        if user and settings.FRONTEND_URL and settings.DEFAULT_FROM_EMAIL:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            reset_url = (
                f"{settings.FRONTEND_URL.rstrip('/')}/reset-password"
                f"?uid={uid}&token={token}"
            )
            try:
                send_mail(
                    subject="Réinitialisation de ton mot de passe CampusFlow",
                    message=(
                        "Tu as demandé à réinitialiser ton mot de passe CampusFlow.\n\n"
                        f"Choisis un nouveau mot de passe en ouvrant ce lien : {reset_url}\n\n"
                        "Si tu n'es pas à l'origine de cette demande, ignore ce message."
                    ),
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    recipient_list=[user.email],
                    fail_silently=False,
                )
            except Exception:
                # Do not expose delivery or account status through the API.
                logger.exception("CampusFlow password reset email delivery failed.")

        return Response(
            {"detail": "Si un compte correspond à cette adresse, un lien de réinitialisation sera envoyé."},
            status=status.HTTP_200_OK,
        )


class PasswordResetConfirmView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "password_reset_confirm"

    @transaction.atomic
    def post(self, request):
        if not isinstance(request.data, dict):
            return Response(
                {"detail": "Ce lien de réinitialisation est invalide ou a expiré."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        uid = request.data.get("uid", "")
        token = request.data.get("token", "")
        if not isinstance(uid, str) or not isinstance(token, str) or not uid or not token:
            return Response(
                {"detail": "Ce lien de réinitialisation est invalide ou a expiré."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            user_id = force_str(urlsafe_base64_decode(uid))
            user = User.objects.get(pk=user_id, is_active=True)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            return Response(
                {"detail": "Ce lien de réinitialisation est invalide ou a expiré."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not default_token_generator.check_token(user, token):
            return Response(
                {"detail": "Ce lien de réinitialisation est invalide ou a expiré."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = PasswordResetConfirmSerializer(
            data={"new_password": request.data.get("new_password", "")},
            context={"user": user},
        )
        serializer.is_valid(raise_exception=True)
        user.set_password(serializer.validated_data["new_password"])
        user.save(update_fields=["password"])

        # A password reset is a security event: revoke every outstanding
        # refresh token so existing sessions must authenticate again.
        for outstanding in OutstandingToken.objects.filter(user=user):
            BlacklistedToken.objects.get_or_create(token=outstanding)

        return Response(
            {"detail": "Ton mot de passe a été modifié. Tu peux maintenant te connecter."},
            status=status.HTTP_200_OK,
        )
