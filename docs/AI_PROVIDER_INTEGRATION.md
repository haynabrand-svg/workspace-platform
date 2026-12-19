# CampusFlow AI provider integration

## Current implementation status

The AI Provider Centre currently supports saving and disconnecting provider credentials. Credentials are encrypted with Fernet before being stored in the database. The API returns only a short key hint and never returns the full secret. Credentials are scoped to the signed-in user.

**Important:** provider connection verification and model inference/chat are not implemented yet. Saving a key does not mean that CampusFlow can use the model. No student notes, files, projects or application data are sent to a provider by the current implementation.

## Providers configured in the UI

- OpenAI
- Anthropic Claude
- Google Gemini
- Mistral
- Groq
- OpenRouter
- DeepSeek
- Custom OpenAI-compatible HTTPS endpoint

The custom option is for services that implement the OpenAI chat-completions-compatible request/response format. It is not a universal connector for every AI vendor. Providers with a different protocol need a dedicated server-side adapter.

## Getting a key

Create the key in the provider's official developer console, not in a consumer chat subscription:

- OpenAI: https://platform.openai.com/api-keys
- Anthropic: https://platform.claude.com/keys/api-keys
- Google Gemini: https://aistudio.google.com/app/apikey
- Mistral: https://console.mistral.ai/api-keys/
- Groq: https://console.groq.com/keys
- OpenRouter: https://openrouter.ai/keys
- DeepSeek: https://platform.deepseek.com/api_keys

Copy the secret once and paste it only into the authenticated AI Provider Centre form. Do not put it in a chat message, issue, screenshot, frontend source file, Git commit or public environment variable. If a key is exposed, revoke it at the provider and create a replacement.

OpenAI API billing is separate from ChatGPT subscription billing. Gemini API and Anthropic API also have their own developer usage and billing controls. Check each provider's current pricing, quotas and billing settings before enabling usage.

## Server configuration

The backend requires `AI_CREDENTIAL_ENCRYPTION_KEY`, a Fernet key, before it can store credentials. Generate it in a secure environment with:

```bash
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

Set it as a private backend environment variable in Railway. Never commit the value to GitHub or expose it to the frontend. Keep a secure backup: losing this key makes already stored credentials undecryptable. Rotating it requires a planned re-encryption process; do not replace it casually.

## Planned inference architecture

1. The student chooses a provider and model for a specific task.
2. CampusFlow checks that the signed-in user owns a configured credential and that the task is allowed.
3. The backend decrypts the key only in memory and calls the provider over HTTPS.
4. The backend normalizes the response into a common format and records usage metadata without logging secrets or private prompt content.
5. The student reviews the result and decides whether to use it.

Provider adapters should be isolated by protocol: OpenAI-compatible, Anthropic Messages, Gemini, and any future native API. Adding a provider should not require changing student-facing features.

## Student data and safety rules

- No provider receives data by default. Each AI action must show what information will be sent and require an explicit choice.
- Send only the minimum context needed for the task. Do not upload an entire student profile or Files library by default.
- Do not send identity documents, grades, contact details or application materials without a clear purpose and informed consent.
- Never let an AI provider submit an application, impersonate a student or invent personal experiences, grades or achievements.
- Give users a way to disconnect a provider and delete stored credentials.
- Apply request size limits, per-user rate limits, usage tracking, budget controls and clear provider error messages.
- Custom endpoints require HTTPS and additional server-side destination validation to prevent server-side request forgery (SSRF). Do not enable arbitrary private-network URLs.

## Provider verification and rollout checklist

- Verify credentials with a low-cost, non-sensitive request before marking them as verified.
- Confirm model availability and endpoint compatibility.
- Add automated tests for authentication, provider errors, timeouts, malformed responses and user isolation.
- Add per-user spend limits and usage visibility before broad rollout.
- Run a privacy review and publish a plain-language explanation of provider data handling.
- Start with opt-in, low-risk tasks such as explaining a concept or helping organize study notes. Keep application drafting candidate-led and require user review.
