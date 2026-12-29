from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import CourseViewSet, StudyItemViewSet, StudySummaryView, WeeklyStudyGoalViewSet

router = DefaultRouter()
router.register("courses", CourseViewSet, basename="study-course")
router.register("items", StudyItemViewSet, basename="study-item")
router.register("goals", WeeklyStudyGoalViewSet, basename="study-goal")

urlpatterns = [
    path("summary/", StudySummaryView.as_view(), name="study-summary"),
    path("", include(router.urls)),
]
