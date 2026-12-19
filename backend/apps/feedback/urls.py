from django.urls import path

from .views import FeedbackDetailView, FeedbackSubmissionView

urlpatterns = [
    path("", FeedbackSubmissionView.as_view(), name="feedback-submissions"),
    path("<int:pk>/", FeedbackDetailView.as_view(), name="feedback-detail"),
]
