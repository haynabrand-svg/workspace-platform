from django.urls import path

from .views import ProviderCredentialDetailView, ProviderCredentialListCreateView

urlpatterns = [
    path("providers/", ProviderCredentialListCreateView.as_view(), name="ai-provider-credentials"),
    path("providers/<str:provider>/", ProviderCredentialDetailView.as_view(), name="ai-provider-credential-detail"),
]
