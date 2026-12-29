from rest_framework import serializers
from .models import Idea, IdeaComment


class IdeaCommentSerializer(serializers.ModelSerializer):
    author_username = serializers.CharField(source="author.get_username", read_only=True)

    class Meta:
        model = IdeaComment
        fields = ["id", "author", "author_username", "body", "created_at"]
        read_only_fields = ["id", "author", "author_username", "created_at"]


class IdeaSerializer(serializers.ModelSerializer):
    author_username = serializers.CharField(source="author.get_username", read_only=True)
    decision_by_username = serializers.CharField(source="decision_by.get_username", read_only=True)
    comments = IdeaCommentSerializer(many=True, read_only=True)
    comment_count = serializers.SerializerMethodField()

    def get_comment_count(self, obj):
        if hasattr(obj, "comment_count"):
            return obj.comment_count
        return obj.comments.count()

    class Meta:
        model = Idea
        fields = [
            "id", "workspace", "author", "author_username", "title", "description",
            "status", "decision_note", "decision_by", "decision_by_username",
            "decision_at", "linked_task", "comments", "comment_count",
            "created_at", "updated_at",
        ]
        read_only_fields = [
            "id", "workspace", "author", "author_username", "status",
            "decision_by", "decision_by_username", "decision_at", "linked_task",
            "comments", "comment_count", "created_at", "updated_at",
        ]
