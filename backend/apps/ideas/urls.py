from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import IdeaViewSet

router = DefaultRouter()
router.register("", IdeaViewSet, basename="workspace-idea")
urlpatterns = [path("workspaces/<int:workspace_id>/ideas/", include(router.urls))]
