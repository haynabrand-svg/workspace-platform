from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import AcceptWorkspaceInvitationView, WorkspaceViewSet

router = DefaultRouter()
router.register("", WorkspaceViewSet, basename="workspace")

urlpatterns = [
    path("invitations/accept/", AcceptWorkspaceInvitationView.as_view(), name="workspace-invitation-accept"),
    *router.urls,
]
