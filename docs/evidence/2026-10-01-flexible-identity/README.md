# Flexible account identity and local services

Issue: [#83](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/83).
Verified on 1 October 2026 (Auckland), with pinned Node 24.20.0/npm 11.19.0,
Flutter 3.47.2/Dart 3.13.2, and real local PostgreSQL.

## Behaviour

The signed-out login page has shorter introduction text and no previous-browser
draft card or published-stages link. Registration offers username, email, or
both; sign-in accepts either linked identifier and the password. Username-only
accounts can author private drafts immediately. Their public email is null and
they have no email-verification badge or mail recovery. Real email is verified
before login and recovery. The authenticated account page adds/changes username,
email and password with current-password confirmation. New email confirmation
retains the same account and owned drafts, and revokes existing sessions and old
recovery links. The existing browser recovery slots remain intact; their explicit
export/import controls live in the signed-in collection.

## Automated verification

```bash
bash scripts/node-tool.sh npm run check
bash scripts/node-tool.sh npm run test:local-services
env PORT=3000 BETTER_AUTH_URL=http://127.0.0.1:3000 WEB_ORIGIN=http://127.0.0.1:5173 bash scripts/node-tool.sh npm run test:integration --workspace @journalocracy/api
bash scripts/node-tool.sh node apps/web/scripts/identity-browser-check.mjs
bash scripts/node-tool.sh node apps/web/scripts/account-authoring-browser-check.mjs
bash scripts/node-tool.sh node --check scripts/local-services.mjs
bash scripts/node-tool.sh node_modules/.bin/eslint --config apps/api/eslint.config.js scripts/local-services.mjs
git diff --check
```

The full check passed: **338 Web tests**, **8 API unit/health tests**, **58 contracts tests**,
lint/typechecks, generated-art checks and all builds. The real PostgreSQL
integration suite passed **95 tests in eight files**. Its legacy fixtures use
the explicitly supplied 3000/5173 test origins; the running team checkout's API
configuration remains on 3001.

Meaningful regressions cover normalized uniqueness, neutral duplicate signup and
ineligible recovery, current-password rejection, owner isolation, account/session
preconditions, pending-email expiry/supersession/concurrent claims, old-session
revocation, and delayed sign-in/reset consumption/issuance during identity changes.
An independent security review reproduced a delayed native recovery-issuance race.
The fix serializes issuance and consumption with account edits and revalidates the
identity/credential snapshot before inserting a token. Three deterministic
PostgreSQL regressions cover delayed issuance after email confirmation, password
change and recovery reset. Independent handler re-review found the original issue
closed and no further actionable findings.

Both **Chromium and WebKit** completed all three real registrations, email gating,
both login identifiers, wrong-password rejection, username edits, adding and
verifying email, password change, captured-mail recovery, same-owner draft retention
and 390px account settings with no horizontal overflow or uncaught errors.
The scripts use only `swaybound_test`, temporary capture directories and fictional
accounts, removing only their created users afterward. Named test auth-rate counters
are reset between UI steps; persisted abuse resistance is tested independently in
the API suite. No external email delivery is implied. Tokens/cookies remain in
memory and are absent from evidence. Results are in [browser-results.json](browser-results.json).

The existing authoring journey also passed both engines: signed-out recovery-slot
preservation, signed-in JSON download, cancelled and confirmed owner import,
database save/reload and deduplicated reopening. The historical W03 evidence is
preserved separately; current screenshots are under [account-authoring](account-authoring/).

## UI evidence

- [Chromium: simplified login](chromium-simplified-login.png)
- [Chromium: username-only account](chromium-username-only-settings.png)
- [Chromium: verified account after recovery](chromium-verified-recovered-settings.png)
- [Chromium: account settings at 390px](chromium-settings-390.png)
- [WebKit: simplified login](webkit-simplified-login.png)
- [WebKit: username-only account](webkit-username-only-settings.png)
- [WebKit: verified account after recovery](webkit-verified-recovered-settings.png)
- [WebKit: account settings at 390px](webkit-settings-390.png)

The desktop login and WebKit narrow settings screenshots were visually inspected.
They show the removed entry points, readable account controls and intact layout.

## Local data and acceptance boundary

Actual macOS lifecycle acceptance passed: all three services became ready with
their listening sockets belonging to the recorded process groups; repeating start
reused that managed set. Stop closed API 3001, Web 5173 and Inbox 8025 while the
same PostgreSQL cluster on 55438 remained running. Restart retained the data
hashes/counts of all 21 application tables and the durable fictional test account.
A controlled second starter while the first held a live lock was rejected without
replacing its run/state. The seven isolated Node regressions also passed, including
live/stale locks, command boundaries, service markers and restart/reuse. The final
independent helper review found all reported lock issues closed. After restart,
actual Chromium HTTP login through both identifiers, account settings and visible
captured verification in Inbox passed. Screenshots:
[team account settings](live-team-account-settings.png) and
[Local Inbox](live-local-inbox.png). Other private recipients are omitted from the
Inbox screenshot. No old checkout service runs on 3000 or 55437. Linux helper
lifecycle was not executed in this local acceptance.

The launcher never automatically unlinks a stale startup lock: that can delete a
replacement live lock during concurrent recovery. It reports the protected path
for inspection without changing processes or state. Ordinary starts release only
their own lock nonce.

Before applying the additive identity migration, private custom archives of the
team application and test databases were fully restored into disposable databases
and checked, then only those disposable databases were removed. The live application
migration preserved the data hashes/counts of all 20 pre-existing application tables;
the new pending-email table started empty. The existing User IDs and draft ownership
were not rewritten. A fresh durable fictional team test account was then registered,
locally verified and checked with both username and email login using the user's
previously supplied test password. No old-checkout account or drafts were copied.

External SMTP/provider delivery remains deferred under the earlier W02 instruction.
Local capture, automated checks and security re-review do not constitute a team
member's repository approval or a merge.
