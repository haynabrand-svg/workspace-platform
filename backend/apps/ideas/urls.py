from django.urls import path
from rest_framework.routers import DefaultRouter
from .views import IdeaViewSet

router = DefaultRouter()
router.register("", IdeaViewSet, basename="workspace-idea")
urlpatterns = [path("workspaces/<int:workspace_id>/ideas/", include_router := __import__("django.urls", fromlist=["include"]).include(router.urls))]
