# Mobile login and AI configuration

Apply `migrations/20261204_mobile_authorization.sql` after the existing mobile-session
migration. Keep the same PostgreSQL database and signing configuration used by the
CashPay handoff. No migration deletes or renames existing data.

`/login` is full screen; the dashboard shows it when no session is available.
The browser login shows the account name/photo before continuing. Mobile consent
issues a 90-second single-use code, redeemable only with its PKCE verifier. Tokens
are hashed in the database and expire after 30 days. The mobile app stores the
credential in SecureStore, never in project WebViews.

The developer portal must also deploy its social-login routes and migration.
Register GitHub/Facebook credentials on that portal only (see its social-login guide).
Google retains its existing portal configuration.

Server AI keys now enable their default model when no model variable is set:

| Provider | Key | Optional model override |
| --- | --- | --- |
| OpenAI | OPENAI_API_KEY | OPENAI_CODEX_MODEL or OPENAI_MODEL |
| Gemini | GEMINI_API_KEY | GEMINI_MODEL |
| Claude | ANTHROPIC_API_KEY | ANTHROPIC_MODEL |

Gemini also accepts GOOGLE_GENERATIVE_AI_API_KEY, GOOGLE_AI_API_KEY or GOOGLE_API_KEY.
Model access and provider quotas remain subject to the configured account. Credits
are still enforced for platform keys. Missing personal-key tables no longer hide a
configured platform provider. Redis is not required to enable the send button.

Voice dictation uses the existing transcription route and OPENAI_TRANSCRIBE_MODEL
(default gpt-4o-transcribe). An OpenAI key with access to transcription is required.
It does not require a separately configured coding model anymore.

Verification: typecheck, contract tests, production Next build; mobile typecheck,
tests and Android/iOS Hermes bundles. OAuth provider login, microphone capture on a
physical phone, and billable AI generation require staging credentials and device
validation; compilation is not evidence of those end-to-end outcomes.

## 2026-12-05 — consent and neutral login

The default origin now matches the existing production login redirect
(`https://ai.cashpay-all.com`) when STUDIO_PUBLIC_ORIGIN is unset. A configured
STUDIO_PUBLIC_ORIGIN still takes precedence; set it to the public HTTPS origin,
not the private upstream port. Client Host/forwarded headers are not trusted.

Mobile consent additionally uses an independent random, HTTP-only host cookie and
hidden form proof, compared in constant time. Missing/opaque browser Origin is
accepted only with that proof; explicit foreign origins and cross-site submissions
remain rejected. Authentication, one-use code and PKCE verification are unchanged.
Failures redirect to the consent interface with a readable message instead of raw JSON.
Users must restart sign-in from the app after deployment to obtain the new proof.
No new migration or secret is required for this correction.
