from django.urls import path
from .views import GlobalSearchView, OverviewView, health_check

urlpatterns = [
    path("health/", health_check, name="health-check"),
    path("overview/", OverviewView.as_view(), name="workspace-overview"),
    path("search/", GlobalSearchView.as_view(), name="workspace-global-search"),
]
