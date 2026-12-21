from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

User = get_user_model()


class RegistrationSerializer(serializers.ModelSerializer):
    # Disable field-level uniqueness messages so username and email collisions
    # receive the same generic response from the registration endpoint.
    username = serializers.CharField(max_length=150, validators=[])
    email = serializers.EmailField(required=True)
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    class Meta:
        model = User
        fields = ["id", "username", "email", "password"]
        read_only_fields = ["id"]

    def validate(self, attrs):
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

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()


class PasswordResetConfirmSerializer(serializers.Serializer):
    new_password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate_new_password(self, value):
        validate_password(value, user=self.context.get("user"))
        return value
