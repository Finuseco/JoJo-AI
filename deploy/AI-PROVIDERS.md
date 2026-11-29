# Chat providers and personal API keys

JoJo chat supports OpenAI Responses, Google Gemini generateContent, and Anthropic
Messages. It sends the selected provider, billing source and model all the way
through the streaming route to the coding adapter. No key is sent to the browser
or stored in localStorage. Project context, chat history and attachments are sent
to the provider selected by the user. No provider fallback or credential fallback
occurs after an error.

## Server configuration

```dotenv
OPENAI_API_KEY=
OPENAI_CODEX_MODEL=
OPENAI_CODEX_MODELS=
GEMINI_API_KEY=
GEMINI_MODEL=
GEMINI_MODELS=
ANTHROPIC_API_KEY=
ANTHROPIC_MODEL=
ANTHROPIC_MODELS=
```

Choose model identifiers enabled in the corresponding provider account. *_MODEL
is the default; *_MODELS optionally adds comma-separated allowed choices. No
unverified model identifier is hardcoded. A Pro-tier Gemini or Claude model can
be selected if configured and supported by the account. Unconfigured providers
remain visible but cannot send messages. Server key and model enable shared chat
without any personal key. Personal mode needs a saved personal key and an allowed
model, but does not require the platform's API key.

Keep the existing INTEGRATION_ENCRYPTION_KEY (32 bytes, base64). Never rotate it
without re-encrypting existing GitHub/OpenAI credentials. New personal keys use
the same authenticated AES-256-GCM encryption, scoped by user and provider. Key
metadata returns only presence, never a key or ciphertext. Keys are cleared from
the password input after saving or switching providers. Saving is not a live key
validation; actual generation reports refusal/quota/model errors without logging
or returning upstream response bodies.

## Database / Adminer

Run migrations/20261129_ai_providers.sql once in the existing PostgreSQL database.
It only creates jojo_ai_provider_accounts for Gemini/Claude keys. OpenAI retains
its existing table and keys. The same CREATE TABLE IF NOT EXISTS is included in
the existing foundation migration for new installations. Shared-provider chat
works without this new table; saving Gemini/Claude personal keys requires it.

## Credits and behavior

Shared mode uses the existing generation ledger: one generation unit, daily
credits first, then paid credits. Personal mode reserves zero units and the
provider bills the user's API account. Failure refunds a reserved shared unit
through the existing ledger. Concurrent-run and request-id controls are retained.
No per-token or provider-specific tariff has been introduced. Successful result
metadata records provider, model and billing source in the generation ledger.

All providers produce the same validated JSON proposal and pending file review.
Incomplete, blocked, malformed or oversized outputs fail rather than applying
partial files. OpenAI retains live token progress. Gemini/Claude return a bounded
complete response, so their UI waits for the provider and then shows the result;
no fabricated token streaming. Attachments support validated images, text and
PDF where the configured model supports them. Gemini/Claude do not enable native
web search in this implementation; existing URL-reading context remains available.
Voice transcription and logo generation retain their separate OpenAI settings.

An API account is distinct from ChatGPT, Gemini Advanced, Claude or GitHub Copilot
subscriptions. Copilot is not exposed as a fake general API provider. No arbitrary
user-supplied endpoint is accepted, and no model source code is redistributed.

## Official references reviewed

- https://platform.openai.com/docs/api-reference/responses
- https://ai.google.dev/api/generate-content (redirects to Google AI Studio reference)
- https://platform.claude.com/docs/en/api/messages/create
- https://platform.claude.com/docs/en/manage-claude/authentication

Adapters use fixed official HTTPS endpoints, bounded response sizes and timeouts.
Claude pins the existing Messages protocol version 2023-06-01 and uses a scoped
API key. Accounts requiring a workspace selection are not currently configurable;
use a workspace-scoped key. No external retry after an ambiguous paid request.

Validation uses contract adapters and browser fixtures. Live paid requests with
OpenAI/Gemini/Claude customer credentials cannot be claimed without such credentials.
