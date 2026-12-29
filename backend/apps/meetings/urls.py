from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    MeetingInvitationListCreateView,
    MeetingInvitationRevokeView,
    MeetingRoomViewSet,
    MeetingTokenView,
)

router = DefaultRouter()
router.register("", MeetingRoomViewSet, basename="meeting-room")

urlpatterns = [
    path("<uuid:room_id>/token/", MeetingTokenView.as_view(), name="meeting-token"),
    path("<uuid:room_id>/invitations/", MeetingInvitationListCreateView.as_view(), name="meeting-invitations"),
    path("<uuid:room_id>/invitations/<uuid:invitation_id>/", MeetingInvitationRevokeView.as_view(), name="meeting-invitation-revoke"),
    path("", include(router.urls)),
]
