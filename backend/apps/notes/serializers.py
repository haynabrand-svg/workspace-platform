from django.db.models import Q
from rest_framework import serializers

from apps.boxes.models import Box
from apps.files.models import FileAsset
from apps.workspaces.models import WorkspaceMembership
from .models import Note


class NoteSerializer(serializers.ModelSerializer):
    box = serializers.PrimaryKeyRelatedField(queryset=Box.objects.all(), required=False, allow_null=True)
    audio_file = serializers.PrimaryKeyRelatedField(queryset=FileAsset.objects.all(), required=False, allow_null=True)

    class Meta:
        model = Note
        fields = ["id", "box", "audio_file", "title", "content", "created_at", "updated_at"]
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate_box(self, box):
        request = self.context.get("request")
        if box and request:
            if box.workspace_id:
                if not WorkspaceMembership.objects.filter(workspace_id=box.workspace_id, user=request.user).exists():
                    raise serializers.ValidationError("You do not have access to this shared Box.")
            elif box.owner_id != request.user.id:
                raise serializers.ValidationError("You do not have access to this Box.")
        return box

    def validate_audio_file(self, audio_file):
        request = self.context.get("request")
        if audio_file and request and audio_file.owner_id != request.user.id:
            raise serializers.ValidationError("You do not have access to this recording.")
        return audio_file
