from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import AcceptWorkspaceInvitationView, StudioBoardDetailView, StudioBoardListCreateView, WorkspaceViewSet

router = DefaultRouter()
router.register("", WorkspaceViewSet, basename="workspace")

urlpatterns = [\n    path("studio/boards/", StudioBoardListCreateView.as_view(), name="studio-board-list-create"),\n    path("studio/boards/<int:pk>/", StudioBoardDetailView.as_view(), name="studio-board-detail"),
    path("invitations/accept/", AcceptWorkspaceInvitationView.as_view(), name="workspace-invitation-accept"),
    *router.urls,
]
