from django.urls import path

from .views import AiAssistView, ProviderCredentialDetailView, ProviderCredentialListCreateView, ProviderVerifyView

urlpatterns = [
    path("providers/", ProviderCredentialListCreateView.as_view(), name="ai-provider-credentials"),
    path("providers/<str:provider>/", ProviderCredentialDetailView.as_view(), name="ai-provider-credential-detail"),
    path("providers/verify/", ProviderVerifyView.as_view(), name="ai-provider-verify"),
    path("assist/", AiAssistView.as_view(), name="ai-assist"),
]
