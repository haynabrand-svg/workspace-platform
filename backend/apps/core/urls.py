from django.urls import path
from .views import CampusFlowAdminOverviewView, GlobalSearchView, OverviewView, UserPreferenceView, health_check

urlpatterns = [
    path("health/", health_check, name="health-check"),
    path("overview/", OverviewView.as_view(), name="workspace-overview"),
    path("admin/overview/", CampusFlowAdminOverviewView.as_view(), name="campusflow-admin-overview"),
    path("search/", GlobalSearchView.as_view(), name="workspace-global-search"),
    path("preferences/<slug:key>/", UserPreferenceView.as_view(), name="workspace-user-preference"),
]
