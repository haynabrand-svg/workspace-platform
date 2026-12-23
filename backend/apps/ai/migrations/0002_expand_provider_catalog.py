from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("ai", "0001_initial")]

    operations = [
        migrations.AlterField(
            model_name="providercredential",
            name="provider",
            field=models.CharField(
                choices=[
                    ("openai", "OpenAI"),
                    ("anthropic", "Anthropic"),
                    ("gemini", "Google Gemini"),
                    ("mistral", "Mistral"),
                    ("groq", "Groq"),
                    ("openrouter", "OpenRouter"),
                    ("deepseek", "DeepSeek"),
                    ("custom", "Custom OpenAI-compatible endpoint"),
                ],
                max_length=32,
            ),
        ),
        migrations.AddField(
            model_name="providercredential",
            name="base_url",
            field=models.URLField(blank=True, max_length=500),
        ),
        migrations.AddField(
            model_name="providercredential",
            name="default_model",
            field=models.CharField(blank=True, max_length=160),
        ),
    ]
