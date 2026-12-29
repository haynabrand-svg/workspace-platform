# CampusFlow AI provider integration

## Current implementation status

The AI Provider Centre supports saving, disconnecting, testing and using provider credentials. Credentials are encrypted with Fernet before being stored in the database. The API returns only a short key hint and never returns the full secret. Credentials are scoped to the signed-in user. Provider verification and AI assistance are available only after the user initiates the request. Each AI request requires an explicit consent checkbox and sends only the text entered in that prompt; CampusFlow does not automatically attach the student's profile, files, projects or application records.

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

Set it as a private backend environment variable in Railway. The production backend environment has this variable configured. Never commit the value to GitHub or expose it to the frontend. Keep a secure backup: losing this key makes already stored credentials undecryptable. Rotating it requires a planned re-encryption process; do not replace it casually.

## Current inference architecture

1. The student chooses a provider and model for a specific task.
2. CampusFlow checks that the signed-in user owns a configured credential and that the task is allowed.
3. The backend decrypts the key only in memory and calls the provider over HTTPS.
4. The backend normalizes the response and records request counts and character totals only; it does not store the prompt or response text.
5. The student reviews the result and decides whether to use it.

The current backend adapters support OpenAI-compatible chat-completions endpoints (OpenAI, Mistral, Groq, OpenRouter, DeepSeek and custom endpoints), Anthropic Messages, and Gemini generateContent. Provider requests use HTTPS, a bounded timeout and a bounded response size. Provider error bodies are not returned to students. Custom endpoints must use HTTPS on port 443, resolve to public IP addresses, and cannot redirect. Add a dedicated adapter for any provider that uses a different API protocol.

## Student data and safety rules

- No provider receives data by default. Each AI action must show what information will be sent and require an explicit choice.
- Send only the minimum context needed for the task. Do not upload an entire student profile or Files library by default.
- Do not send identity documents, grades, contact details or application materials without a clear purpose and informed consent.
- Never let an AI provider submit an application, impersonate a student or invent personal experiences, grades or achievements.
- Give users a way to disconnect a provider and delete stored credentials.
- Apply request size limits and per-user rate limits. CampusFlow shows request counts and character totals, not dollar costs; check the provider's billing dashboard for actual charges. No automatic dollar spending cap is currently enforced.
- Custom endpoints require HTTPS and additional server-side destination validation to prevent server-side request forgery (SSRF). Do not enable arbitrary private-network URLs.

## Provider verification and rollout checklist

- Connection verification sends a small prompt to the selected provider and may incur a small API charge.
- Confirm model availability and endpoint compatibility.
- Automated tests cover explicit consent, model IDs, credential isolation, key encryption and custom endpoint private-network rejection. Continue adding adapter-specific mocked tests for provider errors, timeouts and malformed responses.
- Add per-user spend limits before broad rollout; current usage visibility is a request/character summary only.
- Run a privacy review and publish a plain-language explanation of provider data handling.
- Start with opt-in, low-risk tasks such as explaining a concept or helping organize study notes. Keep application drafting candidate-led and require user review. AI usage is rate-limited per user (5 connection checks/hour and 20 assistance requests/hour).
