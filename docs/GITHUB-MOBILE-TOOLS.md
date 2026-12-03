# Shared GitHub projects and assistant tools

Web and mobile use the same project IDs and account ownership. The project list
includes linked repository and branch, excludes unaccepted collaborations and
avoids duplicating an owner's project when multiple collaborators exist. Mobile
refreshes on foreground and provides an explicit history refresh button.

GitHub connection uses the existing server OAuth app. `/mobile/github` shows the
signed-in account before sending the browser through authorization. Users must
sign into the same JoJo account as on mobile. No GitHub secret or token is copied
into the mobile app. Repository browsing uses the paginated authenticated route.
After cloning/importing on either client, the project is available on the other.

## Deployment

Apply `migrations/20261203_assistant_tools.sql` in Adminer, in addition to the prior
mobile-session migration. Build/restart the server, then install the updated
mobile binary. Existing GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET,
STUDIO_PUBLIC_ORIGIN and encryption configuration are reused. The GitHub OAuth
callback stays `/api/integrations/github/callback`. No new provider key is needed.
Worker commands require the existing isolated runtime worker configuration.

## Proposed actions

The assistant response can include up to five `commands`. They are stored as
pending proposals and visible in both chat interfaces. Users can also enter them
manually. Use Prepare to view the comparison or current file revision, then
Confirm to execute. Tools are restricted to project owners and the proposing
account. Execution claims a proposal atomically, preventing double submission.

- `npm install`, `npm install package`, `npm run script`, `npm test`: submit real
  jobs to the existing worker. Submission is not build completion; inspect logs.
- `git status`: compare project files with the linked GitHub branch.
- `git pull`: merge the prepared comparison. Concurrent changes and conflicts
  are rejected by the existing Git synchronizer.
- `git push Describe the change`: create a commit through the existing GitHub
  API route. A description is required. No force push is allowed.
- `rm public/old.png`: delete one exact project file using its prepared revision.
- `image crop public/logo.png 0 0 128 128`: crop a real PNG and create a pending
  binary-file proposal. Review and approve the image before replacing the file.

Git commands here are routed to JoJo's GitHub REST integration, not executed as
shell commands. This is not a general-purpose unrestricted shell. Recursive
removal, redirections, command chaining and arbitrary system commands are refused.
Repository cloning remains available through the GitHub import panel.

The assistant can read recent action results and actual runtime job logs during
the next chat request. The Analyze button drafts a follow-up; it does not spend
credits or send another prompt automatically. Automatic infinite agent loops are
not enabled. A failed submission is not silently retried: inspect the result and
worker state before creating another proposal.

## GitHub references checked

- https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps
- https://docs.github.com/en/rest/repos/repos#list-repositories-for-the-authenticated-user
- https://docs.github.com/en/rest/git/refs#update-a-reference
- https://docs.github.com/en/rest/guides/using-the-rest-api-to-interact-with-your-git-database

The existing OAuth state binding and server-side encrypted token storage remain.
Push uses `force: false`; snapshot and branch checks precede writes. Documentation
review and local tests do not constitute a live OAuth/device or production-worker
acceptance test.
