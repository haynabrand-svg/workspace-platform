from django.urls import path

from .design_views import DesignDocumentDetailView, DesignDocumentListCreateView

urlpatterns = [
    path("", DesignDocumentListCreateView.as_view(), name="design-document-list-create"),
    path("<int:pk>/", DesignDocumentDetailView.as_view(), name="design-document-detail"),
]
