# JoJo AI native client

The separate React Native app uses the existing project, history, file, GitHub,
credit and AI provider services. The web interface is unchanged. Only project
previews use a WebView; no studio website is embedded in the mobile shell.

## Deploy the API bridge

Apply `migrations/20261203_mobile_sessions.sql` to the existing PostgreSQL database
with Adminer. It adds only a mobile access table and index. Then build and restart
JoJo AI as usual. No production migration is performed by this commit.

Sign into `/mobile` in the browser, create a personal mobile access and paste it
into the app. It expires after 30 days and is revocable. The database stores only
its SHA-256 hash; the app uses Expo SecureStore. No new signing secret is required.
The page can revoke all mobile accesses; app logout revokes only its current one.

POST `/api/v1/mobile/session` accepts signed-in browser sessions only. DELETE
revokes access. Native API calls use `Authorization: Bearer jojo_mobile_…` without
an Origin header. Invalid bearer tokens cannot fall back to a browser cookie.
Existing server-side project ownership checks still apply to every operation.
Never send a mobile credential to a project preview or external site.

## Routes used

- GET `/api/v1/session`: identity and credit balance.
- GET `/api/v1/mobile/capabilities`: configured models and actual media capability flags.
- GET/POST `/api/v1/projects`: shared projects and new conversation workspaces.
- GET `/api/v1/projects/:id/chat`: persistent conversation history.
- POST `/api/v1/workspace/actions`: existing AI, generation progress and proposal actions.
- GET/PUT `/api/v1/projects/:id/files`: file contents and revision-protected writes.
- GET/POST `/api/integrations/ai`: configured providers and encrypted personal keys.
- GET/POST `/api/projects/:id/github`: history, import, compare, merge and push.
- GET `/api/projects/:id/preview`: isolated project sources or published preview URL.
- GET/POST `/api/projects/:id/runtime`: real worker jobs, commands and diagnostics.

## Images and models

`assets.generateImageAsset` extends the existing image generation workflow while
`generateLogo` preserves its previous signature and default logo behavior. Images
are real PNG results recorded as pending changes, with the existing generation
ledger and error refund path. There is no placeholder result. The API needs
`OPENAI_IMAGE_MODEL` and either `OPENAI_API_KEY` or a user's compatible personal
key. Native images respect shared/own billing selection. General images do not
require a coding model unless code integration is requested.

Coding models are only those configured in the existing OPENAI_CODEX_MODEL(S),
GEMINI_MODEL(S) and ANTHROPIC_MODEL(S) settings. A consumer subscription does not
automatically enable API access. The app never claims that all provider models
are available. Video/audio generation and mobile subscription checkout have no
implemented backend yet and are explicitly unavailable in capabilities.

## Validation and limits

Local validation covers TypeScript, server contract tests, native preview
isolation tests, production Next.js build and Android/iOS JavaScript bundles.
It does not prove real-device execution or live AI generation. After deployment,
validate account linking/revocation, two-account isolation, concurrent file
writes, generation/proposal review, Git sync and worker failures on a test account.
Native Android project execution still requires a real emulator service.
