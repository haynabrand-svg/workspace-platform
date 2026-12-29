from rest_framework import serializers

from apps.boxes.models import Box
from apps.files.models import FileAsset
from apps.workspaces.models import WorkspaceMembership
from .models import Note


class NoteSerializer(serializers.ModelSerializer):
    box = serializers.PrimaryKeyRelatedField(queryset=Box.objects.all(), required=False, allow_null=True)
    content = serializers.CharField(required=False, allow_blank=True, max_length=100000)
    audio_file = serializers.PrimaryKeyRelatedField(queryset=FileAsset.objects.all(), required=False, allow_null=True)
    can_manage_audio = serializers.SerializerMethodField()
    can_manage_location = serializers.SerializerMethodField()
    can_delete = serializers.SerializerMethodField()

    class Meta:
        model = Note
        fields = ["id", "box", "audio_file", "audio_visibility", "can_manage_audio", "can_manage_location", "can_delete", "title", "content", "created_at", "updated_at"]
        read_only_fields = ["id", "can_manage_audio", "created_at", "updated_at"]

    def validate_box(self, box):
        request = self.context.get("request")
        if box and request:
            if box.workspace_id:
                if not WorkspaceMembership.objects.filter(workspace_id=box.workspace_id, user=request.user).exists():
                    raise serializers.ValidationError("You do not have access to this shared Box.")
            elif box.owner_id != request.user.id:
                raise serializers.ValidationError("You do not have access to this Box.")
        return box

    def get_can_manage_audio(self, obj):
        request = self.context.get("request")
        return bool(request and request.user.is_authenticated and obj.owner_id == request.user.id)

    def get_can_manage_location(self, obj):
        request = self.context.get("request")
        return bool(request and request.user.is_authenticated and obj.owner_id == request.user.id)

    def get_can_delete(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False
        if obj.owner_id == request.user.id:
            return True
        if obj.box_id and obj.box.workspace_id:
            return WorkspaceMembership.objects.filter(
                workspace_id=obj.box.workspace_id,
                user=request.user,
                role__in=[WorkspaceMembership.OWNER, WorkspaceMembership.ADMIN],
            ).exists()
        return False

    def to_representation(self, instance):
        data = super().to_representation(instance)
        request = self.context.get("request")
        if (
            instance.audio_visibility == Note.AUDIO_PRIVATE
            and request
            and request.user.is_authenticated
            and instance.owner_id != request.user.id
        ):
            data["audio_file"] = None
        return data

    def validate(self, attrs):
        request = self.context.get("request")
        if self.instance and request and self.instance.owner_id != request.user.id:
            # Collaborators may edit shared note content, but only its author
            # controls the note's location, recording and sharing preference.
            # Moving the note could otherwise hide it from its author.
            attrs.pop("box", None)
            attrs.pop("audio_file", None)
            attrs.pop("audio_visibility", None)

        box = attrs.get("box", self.instance.box if self.instance else None)
        visibility = attrs.get(
            "audio_visibility",
            self.instance.audio_visibility if self.instance else Note.AUDIO_PRIVATE,
        )
        if visibility == Note.AUDIO_SHARED and (not box or not box.workspace_id):
            raise serializers.ValidationError({
                "audio_visibility": "Audio can be shared only when the note belongs to a shared Workspace Box."
            })
        return attrs

    def validate_audio_file(self, audio_file):
        request = self.context.get("request")
        if audio_file and request and audio_file.owner_id != request.user.id:
            raise serializers.ValidationError("You do not have access to this recording.")
        return audio_file
