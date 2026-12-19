from django.conf import settings
from django.db import models


class ProviderCredential(models.Model):
    OPENAI = "openai"
    ANTHROPIC = "anthropic"
    GEMINI = "gemini"
    PROVIDERS = [
        (OPENAI, "OpenAI"), (ANTHROPIC, "Anthropic"), (GEMINI, "Google Gemini"),
        ("mistral", "Mistral"), ("groq", "Groq"), ("openrouter", "OpenRouter"),
        ("deepseek", "DeepSeek"), ("custom", "Custom OpenAI-compatible endpoint"),
    ]

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="ai_provider_credentials")
    provider = models.CharField(max_length=32, choices=PROVIDERS)
    base_url = models.URLField(max_length=500, blank=True)
    default_model = models.CharField(max_length=160, blank=True)
    encrypted_api_key = models.TextField()
    key_hint = models.CharField(max_length=8)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    verified_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["user", "provider"], name="unique_user_ai_provider_credential")]
        ordering = ["provider"]

    def __str__(self):
        return f"{self.user_id}:{self.provider}"


class AIUsageRecord(models.Model):
    REQUEST_KINDS = [("verification", "Connection verification"), ("assistance", "AI assistance")]
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="ai_usage_records")
    provider = models.CharField(max_length=32)
    model = models.CharField(max_length=160)
    request_kind = models.CharField(max_length=20, choices=REQUEST_KINDS)
    input_chars = models.PositiveIntegerField(default=0)
    output_chars = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["user", "created_at"], name="ai_usage_user_created_idx")]

