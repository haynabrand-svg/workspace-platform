from django.urls import path

from .views import AnnouncementCollectionView, AnnouncementDetailView, AnnouncementPreferenceView

urlpatterns = [
    path("preferences/", AnnouncementPreferenceView.as_view(), name="announcement-preferences"),
    path("", AnnouncementCollectionView.as_view(), name="announcement-list-create"),
    path("<int:pk>/", AnnouncementDetailView.as_view(), name="announcement-detail"),
]
