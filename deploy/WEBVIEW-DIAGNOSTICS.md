# WebView diagnostics and repair workflow

The preview API previously converted every exception (including database/schema
failures) into HTTP 403 “Aperçu privé ou projet introuvable”. It now distinguishes
invalid ID (400), missing project (404), actual access denial (403) and unexpected
service failure (503, safe message plus correlation reference). Public projects
still bypass membership requirements; private previews retain access checks.

For members, unpublished previews report worker availability and last job state.
The public preview never exposes internal job diagnostics. Build-required pages
explain that public visibility does not compile/publish code. Existing published
artifacts remain available when a later build fails; the studio shows the latest
task separately. A retry button reloads the preview.

The studio WebView inspects preview/runtime responses and offers a diagnostic
shortcut. Terminal jobs offer a correction shortcut with command/status/error and
the last 14,000 characters of real logs. Both prefill chat, without a hidden paid
request or automatic file overwrite. User reviews and sends the diagnostic, then
accepts proposed edits in Modifications, or edits source manually, and recompiles
and publishes. Logs are untrusted data; users should review them before sending.
Cross-origin browser errors/HTTPS failures cannot be inspected inside third-party
published frames; the panel provides the published URL for direct diagnosis.

No dependency, environment variable or database migration added.
Validation: typecheck and contract tests cover public access without login,
private denial, missing projects, database failures, unreachable workers and
verified custom preview URLs. Production build also checked.
The public News preview payload (/p/4) was retrieved and rendered in a local
browser test. Its plain JavaScript modules were incorrectly classified as requiring
a build. Local ES module imports now resolve through an import map inside the
isolated preview. TypeScript/JSX entry points still require compilation. This does
not provide a server runtime for backend APIs; the News interface reports its
unavailable articles honestly when that backend is absent.

The existing JoJo spinner and referenced-image handling are retained. Published
frames show a slow-loading notice after 15 seconds. JavaScript runtime errors in
source previews appear above the frame. A real build can be started from WebView,
with logs and the existing chat diagnostic shortcut. This is not a security audit.

WebView defaults to the available width; fixed mobile and desktop widths scroll
instead of stretching. Image files open in read-only editor tabs with zoom and
download. Ctrl/Cmd+Shift+S saves text tabs, Ctrl/Cmd+W closes a tab (with unsaved
confirmation), and Ctrl/Cmd+Tab cycles tabs where the browser permits interception.
No domain integration or hosting configuration is removed by these changes.


## Loading and diagnostics follow-up

The latest upstream branch (including 605e102) was checked before this change.
Domain search, Git review/pull/push and image editor tabs remain present. The
public homepage response also contains domain-search-form; no destructive merge
or branch reset was used.

The loader logo is 48px within an 80px ring. An indeterminate progress bar means
work is pending, not a fabricated completion percentage. Source preview requests
time out after 30 seconds with a retryable error. Missing resource and JavaScript
errors are captured from the isolated iframe and relayed only from the expected
window/origin to the studio's diagnostic-to-chat shortcut. Published cross-origin
frames still cannot expose their internal errors to JoJo without cooperation.

Active build jobs are polled every 2.5 seconds while the WebView is mounted, with
real logs and complete/failed/cancelled status. Build alone does not publish its
output; publication remains the explicit existing terminal action. No paid
hosting subscription or domain is required for a source HTML/JS preview.
A successful build is not a vulnerability scan or proof of backend health.
A missing viewport meta is added to source previews; existing viewport settings
and project styles are preserved.

Validation: npm test, production build, browser checks for ES module execution,
News logo rendering, real thrown JS exception, missing image error, responsive
viewport insertion and stopping the loader after API failure. Browser cases use
isolated fixture projects; no production project source was changed.
