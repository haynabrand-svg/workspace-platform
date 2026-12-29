# Workplace AI provider integration — architecture and setup

## What an API key is

An API key is a secret credential that authorizes Workplace's server to send requests to a provider's model API. It is not the AI model itself and it is not the same as a ChatGPT, Claude or Gemini consumer subscription. API usage is generally billed separately by the provider.

## Provider strategy

Workplace should support both native provider APIs and OpenAI-compatible chat-completion APIs.

### Native API adapters
- OpenAI
- Anthropic Claude
- Google Gemini

These providers have different authentication and request/response formats. Each needs a tested adapter.

### OpenAI-compatible providers
- OpenAI
- Mistral
- Groq
- OpenRouter
- DeepSeek
- Other compatible services configured with an HTTPS base URL and model ID.

OpenRouter is a useful optional gateway when a user wants one API key and a single endpoint for models from multiple providers. The actual model slug must still be selected and checked for availability and price.

### Local models
Ollama can run models locally. A cloud-hosted Workplace backend cannot reach a student's localhost machine. Local model support therefore needs a local companion, a user-controlled self-hosted deployment, or another secure connection design. Do not expose a local model server directly to the public internet.

## Credential handling

- API keys are write-only secrets: show the full key only in the input at entry time; never return it from the API.
- Encrypt credentials at rest with a server-side encryption key held in the deployment secret manager.
- Keep credentials scoped to the authenticated user and never share one user's key with another.
- Do not put keys in frontend code, browser storage, source control, analytics or logs.
- Allow disconnect, key rotation, usage visibility and per-user limits.
- Validate provider endpoints. Custom endpoints must use HTTPS; before enabling outbound requests, implement SSRF protections, timeouts and allow/deny controls.
- A provider connection should be marked verified only after a real, minimal test request succeeds.

## Student privacy and consent

Before an AI request, show which provider/model will receive the request and what data is included. Send only the text and selected context the student explicitly chooses to share. Never send a student's full profile, files, grades, application documents or private workspace content by default.

Students should be able to use tools without connecting an AI account if the product offers a centrally funded or non-AI workflow. Explain provider data retention and privacy terms and provide an opt-out.

## AI learning tools planned for Workplace

1. Study tutor: explain concepts, offer hints, ask Socratic questions and adapt explanations to the student's level.
2. Writing coach: feedback on structure, clarity, grammar and vocabulary while preserving the student's own ideas and voice.
3. Language practice: conversation, vocabulary, translation and grammar exercises.
4. Quiz and flashcard maker: generate practice questions from material the student chooses to share.
5. Research helper: build search plans, compare sources and flag claims requiring verification; do not fabricate citations.
6. Project coach: help break projects into milestones, test assumptions and evaluate impact.
7. Coding helper: explain errors, review code and guide learning rather than simply replacing student work.
8. Design assistant: generate editable layout suggestions and copy for flyers, posters, CVs and presentations; the student remains in control of the canvas.

AI output must be labelled as assistance, not official academic or admissions advice. Students must review facts and retain responsibility for submitted work.

## Cost and account models

Three possible models:
- Bring Your Own Key (BYOK): each student connects and pays for their own provider account. Flexible, but adds friction and excludes students who cannot pay.
- Workplace-managed credits: Workplace pays providers and sets transparent usage limits. Better onboarding, but creates operating costs and requires abuse controls.
- Hybrid: a limited shared free allowance, with optional personal keys for advanced use. This is the recommended product direction to evaluate.

Never promise unlimited free AI usage. Display the provider, model, approximate cost/usage when available, and any quota before or after a request.

## Current implementation status

The provider centre currently stores encrypted credentials and provider/model configuration for OpenAI, Anthropic, Gemini, Mistral, Groq, OpenRouter, DeepSeek and custom OpenAI-compatible endpoints. It does not yet send inference requests or verify credentials. The next engineering phase is provider adapters, a test-connection action, explicit per-request consent, rate limits, usage metering and the first student-facing learning tools.
