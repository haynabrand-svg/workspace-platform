from django.urls import path

from .views import FeedbackSubmissionView

urlpatterns = [
    path("", FeedbackSubmissionView.as_view(), name="feedback-submissions"),
]
