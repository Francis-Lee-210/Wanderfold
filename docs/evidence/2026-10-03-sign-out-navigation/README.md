# Community sign-out navigation follow-up — Issue #107

Verified on 2026-10-03 in `refactor/107-react-router-navigation`, based on
`29b2f2e7eb5c82a0f8db96b2e4dc13294e36fe41`. At this checkpoint all changes were
uncommitted, and no commit, push, merge, PR, issue comment or deployment had been
performed. The independent `fix/113-npm-security-advisories` worktree was not
edited by this repair. See the [later publication checks](../2026-10-03-react-router/publication/README.md)
on main `d127063` after PR #115 was merged.

## Fix and regression

If a Community sign-out request remained pending while the user opened Learn,
its old success callback could redirect the new page to `/community`.
`CommunityApp` now captures the existing request generation and checks it before
page-specific state updates, navigation or error presentation. Effect cleanup
invalidates that generation. Successful sign-out still clears tab-scoped playtest
access and broadcasts the session change even after the source page unmounts.
Repeated pending sign-out calls are ignored. Failed sign-out keeps private
content hidden until an explicit session recheck establishes access.

Four router test cases were added: pending success while staying on the author
profile, success after leaving for Learn, failure after leaving for Learn, and
failure on the current route followed by session recovery and retry. Existing
tests for ordinary sign-out and an older session response are retained.

Before the product fix, `npm run test --workspace @journalocracy/web --
src/router.test.tsx` produced **16 passes and 1 failure**: the late-success case
expected `/learn` but received `/community`. After the fix, the focused command
below passed all **24** cases. The browser harness also covers these scenarios
and observes actual BroadcastChannel delivery and sessionStorage cleanup.

## Commands and results

Commands ran from the repository root with Node 24.20.0, npm 11.19.0,
Flutter 3.47.2 / Dart 3.13.2 and Playwright 1.63.0. Browser commands used
`PLAYWRIGHT_BROWSERS_PATH="$PWD/.cache/playwright"` and
`EVIDENCE_DIR="$PWD/docs/evidence/2026-10-03-sign-out-navigation"`.

| Exact command, excluding the shared browser environment above | Result |
| --- | --- |
| `npm run test --workspace @journalocracy/web -- src/router.test.tsx src/community/CommunityApp.test.tsx src/projects/ProjectEditor.navigation.test.tsx` | 24 passed / 3 files |
| `VITEST_MAX_WORKERS=2 SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run check` | Passed: 373 Web tests / 50 files, 11 API unit tests / 7 files, 63 Contracts tests, 7 local-services tests; lint, type checks, generated-art checks and all workspace builds |
| `npm run test:routing --workspace @journalocracy/web` | Chromium and WebKit passed |
| `npm run test:project-navigation --workspace @journalocracy/web` | Chromium and WebKit passed |
| `npm run test:authorization --workspace @journalocracy/web` | Chromium and WebKit passed |
| `npm run lint --workspace @journalocracy/web` | Passed after the final harness adjustment |
| `node --check apps/web/scripts/router-browser-check.mjs` | Passed |
| `git diff --check` | Passed |

The first new browser run failed at its retry assertion: **Workshop account**
was already visible while the request was pending, so that selector did not
establish navigation completion. The harness now explicitly waits for the
target URL before asserting it. Its original failure transcript is retained in
[routing-initial-harness-failure.txt](routing-initial-harness-failure.txt); the
subsequent [routing transcript](routing.txt) records both engines passing.
No product assertion was removed and no timeout was increased.

Other transcripts: [complete check](full-check.txt),
[editor navigation](editor-navigation.txt), [authorization](authorization.txt),
and [final static checks](static-checks.txt). The production build retains the
existing warning about a JavaScript chunk exceeding 500 kB; the build succeeded.

## Interactive acceptance

The agent also operated the app through the in-app browser, independently of
the scripted browser journeys. A disposable HTTP fixture on `127.0.0.1:3039`
served fictional account/profile/draft data to the current checkout's Vite
preview on `127.0.0.1:5199`. Browser storage, React Router and editor logic were
real; controlled storage failure was injected only by the temporary preview.
An initial fixture-only schema mismatch included the private profile revision
in public metadata; it was corrected before acceptance. No app code changed
for that correction. Both preview services were stopped after acceptance.

Observed outcomes:

- Account settings → Community → Author's desk reached the expected views.
- Saving a fictional biography showed the success feedback; the public author
  link displayed the updated biography. Refresh, Back and Forward retained the
  correct public author route.
- Editing a title, leaving through My stages and reopening restored the local
  unsaved edit, with the database revision unchanged.
- Injected recovery-storage failure retained the editor and displayed the
  explicit leave warning. **Keep editing** preserved the title and current URL.
- Explicit **Leave without saving browser recovery** opened My stages. After
  reopening and editing again, the next leave was guarded again.

Screenshots: [saved author profile](interactive-author-profile.png),
[public author profile](interactive-public-profile.png),
[editor leave protection](interactive-editor-guard.png). The editor was checked
at 1440 × 1000; the browser viewport override was reset afterward.

This is agent-operated UI acceptance, not a claim that the human user tested
it. This follow-up does not re-establish real authentication/database integration,
hosted CI, deployment or physical-device acceptance. The previous real API/DB
checks remain separately dated in [main-sync evidence](../2026-10-03-main-sync/README.md).

## Human acceptance steps

Run the router checkout, not an older main build. For an already prepared local
database and configuration, use these commands from this checkout:

```bash
bash scripts/node-tool.sh npm run local:start
bash scripts/node-tool.sh npm run local:status
```

Open the Web URL reported by `local:status` (normally
`http://127.0.0.1:5173/`). For first-time database/configuration setup, follow the
[local backend guide](../../SWAYBOUND_LOCAL_BACKEND.md#start-the-local-services).
Use a disposable test account and stage. An existing published stage provides
its own author's public profile link; publishing a new stage is unnecessary.

1. **Stay on the source page.** Sign in, open Community → Author's desk, enable
   slow network throttling in browser developer tools, then press Sign out.
   Private controls should be hidden while pending. On success, the URL becomes
   `/community`, and Author's desk/Sign out disappear from the header.
2. **Leave before completion.** Sign in again. Visit Learn once so its assets
   are loaded, return to Author's desk, and enable a custom network profile with
   several seconds of latency. Press Sign out, then immediately open Learn while
   `/api/auth/sign-out` is still pending in the Network panel. Once it completes,
   the page must remain at `/learn`. A normal fast request may finish too soon
   to exercise this case; the scripted routing test holds the response exactly.
3. **Request fails.** On Author's desk, block only `*/api/auth/sign-out` using
   the developer tools request-blocking panel, then press Sign out. Expect an
   error, the same URL, and hidden private controls. Remove the block, press
   Check connection / session, then retry Sign out. Restore normal throttling
   and disable request blocking afterward.
4. **Profile navigation.** Open Account settings, Community and Author's desk.
   Check the public name/bio, save a harmless test change, leave and return.
   In Published stages, click an author's byline; verify the author heading,
   biography and stages. Test refresh, Back and Forward on that author URL.
5. **Normal editor leave.** Open a disposable stage, change its title, then
   immediately use My stages or browser Back. Reopen it and confirm the local
   edit is retained. Recovery succeeding quickly may allow navigation without
   a warning; a warning is required when recovery cannot finish safely.
6. **Editor failure and cancellation.** For deterministic failure on the
   disposable stage only, run the following temporary snippet in its developer
   console before making a fresh edit. It affects this tab until reload; it
   does not delete stored drafts or alter application source:

   ```js
   const qaOriginalSetItem = Storage.prototype.setItem;
   Storage.prototype.setItem = function (key, value) {
     if (key.startsWith('swaybound:recovery:')) {
       throw new DOMException('Manual QA recovery failure', 'QuotaExceededError');
     }
     return qaOriginalSetItem.call(this, key, value);
   };
   ```

   Edit the title and click My stages. Choose Keep editing: the title and editor
   URL must remain. Try again and explicitly leave: My stages must open. Reopen
   the stage, make another edit and verify the next leave is protected again.
   Restore storage with `Storage.prototype.setItem = qaOriginalSetItem`, then
   press Retry browser recovery, or save/export test changes before reloading.

The three browser commands in the table provide repeatable Chromium/WebKit
checks if manually arranging pending requests or storage failures is inconvenient.
