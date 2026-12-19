from rest_framework import serializers

from .models import Course, StudyItem


class CourseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Course
        fields = ["id", "name", "subject", "instructor", "term", "color", "created_at", "updated_at"]
        read_only_fields = ["id", "created_at", "updated_at"]


class StudyItemSerializer(serializers.ModelSerializer):
    course_name = serializers.CharField(source="course.name", read_only=True, default="")

    class Meta:
        model = StudyItem
        fields = ["id", "course", "course_name", "title", "item_type", "description", "due_date", "scheduled_at", "estimated_minutes", "status", "priority", "created_at", "updated_at"]
        read_only_fields = ["id", "course_name", "created_at", "updated_at"]

    def validate_course(self, value):
        if value and value.owner_id != self.context["request"].user.id:
            raise serializers.ValidationError("Choose one of your own courses.")
        return value
