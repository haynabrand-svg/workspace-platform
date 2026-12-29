from django.urls import path

from .views import AIUsageView, AiAssistView, ProviderCredentialDetailView, ProviderCredentialListCreateView, ProviderVerifyView

urlpatterns = [
    path("providers/", ProviderCredentialListCreateView.as_view(), name="ai-provider-credentials"),
    path("providers/verify/", ProviderVerifyView.as_view(), name="ai-provider-verify"),
    path("providers/<str:provider>/", ProviderCredentialDetailView.as_view(), name="ai-provider-credential-detail"),
    path("assist/", AiAssistView.as_view(), name="ai-assist"),
    path("usage/", AIUsageView.as_view(), name="ai-usage"),
]
