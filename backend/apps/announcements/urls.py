from django.urls import path

from .views import (
    AnnouncementCollectionView, AnnouncementDetailView, AnnouncementPreferenceView,
    RequestAnnouncementEmailVerificationView, VerifyAnnouncementEmailView,
)

urlpatterns = [
    path("preferences/", AnnouncementPreferenceView.as_view(), name="announcement-preferences"),
    path("preferences/request-verification/", RequestAnnouncementEmailVerificationView.as_view(), name="announcement-email-verification-request"),
    path("preferences/verify/", VerifyAnnouncementEmailView.as_view(), name="announcement-email-verification"),
    path("", AnnouncementCollectionView.as_view(), name="announcement-list-create"),
    path("<int:pk>/", AnnouncementDetailView.as_view(), name="announcement-detail"),
]
