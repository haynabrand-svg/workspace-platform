from datetime import timedelta

from django.db import transaction
from rest_framework import serializers

from .models import Course, StudyItem, WeeklyStudyGoal


class CourseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Course
        fields = ["id", "name", "subject", "instructor", "term", "color", "created_at", "updated_at"]
        read_only_fields = ["id", "created_at", "updated_at"]


class StudyItemSerializer(serializers.ModelSerializer):
    course_name = serializers.CharField(source="course.name", read_only=True, default="")
    recurrence = serializers.ChoiceField(choices=[("none","Does not repeat"),("weekly","Every week"),("biweekly","Every two weeks")], write_only=True, required=False, default="none")
    repeat_until = serializers.DateField(write_only=True, required=False)

    class Meta:
        model = StudyItem
        fields = ["id", "course", "course_name", "title", "item_type", "description", "due_date", "scheduled_at", "estimated_minutes", "status", "priority", "recurrence", "repeat_until", "created_at", "updated_at"]
        read_only_fields = ["id", "course_name", "created_at", "updated_at"]

    def validate_course(self, value):
        if value and value.owner_id != self.context["request"].user.id:
            raise serializers.ValidationError("Choose one of your own courses.")
        return value

    def validate(self, attrs):
        recurrence = attrs.get("recurrence", "none")
        repeat_until = attrs.get("repeat_until")
        scheduled_at = attrs.get("scheduled_at")
        item_type = attrs.get("item_type", getattr(self.instance, "item_type", None))
        if recurrence != "none":
            if item_type != "class":
                raise serializers.ValidationError({"recurrence": "Only class sessions can repeat."})
            if not scheduled_at:
                raise serializers.ValidationError({"scheduled_at": "A start time is required for recurring classes."})
            if not repeat_until:
                raise serializers.ValidationError({"repeat_until": "Choose an end date for the recurring schedule."})
            if repeat_until < scheduled_at.date():
                raise serializers.ValidationError({"repeat_until": "The repeat-until date must be on or after the first class."})
            if repeat_until > scheduled_at.date() + timedelta(days=365):
                raise serializers.ValidationError({"repeat_until": "Recurring schedules can be created up to one year ahead."})
        return attrs

    def create(self, validated_data):
        recurrence = validated_data.pop("recurrence", "none")
        repeat_until = validated_data.pop("repeat_until", None)
        with transaction.atomic():
            first = super().create(validated_data)
            if recurrence != "none" and repeat_until:
                interval_days = 7 if recurrence == "weekly" else 14
                occurrence = first.scheduled_at + timedelta(days=interval_days)
                while occurrence.date() <= repeat_until:
                    clone = {
                        "owner": first.owner,
                        "course": first.course,
                        "title": first.title,
                        "item_type": first.item_type,
                        "description": first.description,
                        "due_date": first.due_date + timedelta(days=interval_days) if first.due_date else None,
                        "scheduled_at": occurrence,
                        "estimated_minutes": first.estimated_minutes,
                        "status": first.status,
                        "priority": first.priority,
                    }
                    StudyItem.objects.create(**clone)
                    occurrence += timedelta(days=interval_days)
        return first


class WeeklyStudyGoalSerializer(serializers.ModelSerializer):
    target_minutes = serializers.IntegerField(min_value=30, max_value=6000)

    class Meta:
        model = WeeklyStudyGoal
        fields = ["id", "week_start", "target_minutes", "created_at", "updated_at"]
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate_week_start(self, value):
        if value.weekday() != 0:
            raise serializers.ValidationError("Choose the Monday that starts the study week.")
        return value
