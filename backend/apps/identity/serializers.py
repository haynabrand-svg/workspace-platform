from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from django.utils import timezone

from apps.core.models import UserPreference
from rest_framework import serializers

User = get_user_model()


class RegistrationSerializer(serializers.ModelSerializer):
    # Disable field-level uniqueness messages so username and email collisions
    # receive the same generic response from the registration endpoint.
    username = serializers.CharField(max_length=150, validators=[])
    email = serializers.EmailField(required=True)
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    terms_accepted = serializers.BooleanField(write_only=True, required=True)

    class Meta:
        model = User
        fields = ["id", "username", "email", "password", "terms_accepted"]
        read_only_fields = ["id"]

    def validate(self, attrs):
        if attrs.get("terms_accepted") is not True:
            raise serializers.ValidationError({"terms_accepted": "Tu dois accepter les conditions et la politique de confidentialité pour créer un compte."})
        username = attrs["username"].strip()
        email = attrs["email"].strip().lower()

        username_exists = User.objects.filter(username__iexact=username).exists()
        email_exists = User.objects.filter(email__iexact=email).exists()
        if username_exists or email_exists:
            raise serializers.ValidationError(
                "Impossible de créer ce compte avec ces informations. "
                "Vérifie les champs ou essaie de te connecter."
            )

        attrs["username"] = username
        attrs["email"] = email
        return attrs

    def validate_password(self, value):
        validate_password(value)
        return value

    @transaction.atomic
    def create(self, validated_data):
        validated_data.pop("terms_accepted")
        user = User.objects.create_user(**validated_data)
        UserPreference.objects.create(
            owner=user,
            key="legal-consent",
            value={
                "terms_version": "2026-12-22",
                "privacy_version": "2026-12-22",
                "accepted_at": timezone.now().isoformat(),
                "source": "registration",
            },
        )
        return user


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()


class PasswordResetConfirmSerializer(serializers.Serializer):
    new_password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate_new_password(self, value):
        validate_password(value, user=self.context.get("user"))
        return value
