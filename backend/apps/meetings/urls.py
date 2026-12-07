from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import MeetingRoomViewSet, MeetingTokenView

router = DefaultRouter()
router.register("", MeetingRoomViewSet, basename="meeting-room")

urlpatterns = [
    path("<uuid:room_id>/token/", MeetingTokenView.as_view(), name="meeting-token"),
    path("", include(router.urls)),
]
