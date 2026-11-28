from rest_framework import serializers

from .models import Box


class BoxSerializer(serializers.ModelSerializer):
    color = serializers.ChoiceField(
        choices=["sage", "blue", "lavender", "peach", "sand"],
        default="sage",
    )

    class Meta:
        model = Box
        fields = ["id", "owner", "name", "description", "color", "created_at", "updated_at"]
        read_only_fields = ["id", "owner", "created_at", "updated_at"]
