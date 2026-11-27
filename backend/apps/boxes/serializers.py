from rest_framework import serializers

from .models import Box


class BoxSerializer(serializers.ModelSerializer):
    class Meta:
        model = Box
        fields = ["id", "name", "description", "color", "created_at", "updated_at"]
        read_only_fields = ["id", "created_at", "updated_at"]
