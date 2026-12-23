from datetime import timedelta

from django.db.models import Q
from django.utils import timezone
from rest_framework import permissions, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Course, StudyItem, WeeklyStudyGoal
from .serializers import CourseSerializer, StudyItemSerializer, WeeklyStudyGoalSerializer


class CourseViewSet(viewsets.ModelViewSet):
    serializer_class = CourseSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Course.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class StudyItemViewSet(viewsets.ModelViewSet):
    serializer_class = StudyItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        queryset = StudyItem.objects.filter(owner=self.request.user).select_related("course")
        item_type = self.request.query_params.get("type")
        status = self.request.query_params.get("status")
        course = self.request.query_params.get("course")
        if item_type in {choice[0] for choice in StudyItem.ITEM_TYPES}:
            queryset = queryset.filter(item_type=item_type)
        if status in {choice[0] for choice in StudyItem.STATUSES}:
            queryset = queryset.filter(status=status)
        if course and course.isdigit():
            queryset = queryset.filter(course_id=int(course))
        return queryset

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    def perform_update(self, serializer):
        serializer.save()


class WeeklyStudyGoalViewSet(viewsets.ModelViewSet):
    serializer_class = WeeklyStudyGoalSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return WeeklyStudyGoal.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class StudySummaryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        today = timezone.localdate()
        week_end = today + timedelta(days=7)
        items = StudyItem.objects.filter(owner=request.user)
        upcoming = items.exclude(status="done").filter(Q(due_date__range=(today, week_end)) | Q(scheduled_at__date__range=(today, week_end))).select_related("course").order_by("due_date", "scheduled_at")[:10]
        overdue = items.exclude(status="done").filter(Q(due_date__lt=today) | (Q(due_date__isnull=True) & Q(scheduled_at__date__lt=today))).count()
        return Response({
            "course_count": Course.objects.filter(owner=request.user).count(),
            "open_items": items.exclude(status="done").count(),
            "completed_items": items.filter(status="done").count(),
            "overdue_items": overdue,
            "due_this_week": items.exclude(status="done").filter(Q(due_date__range=(today, week_end)) | Q(scheduled_at__date__range=(today, week_end))).count(),
            "upcoming": StudyItemSerializer(upcoming, many=True, context={"request": request}).data,
        })
