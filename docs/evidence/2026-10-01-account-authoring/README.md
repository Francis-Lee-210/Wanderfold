# W03: account authoring and previous browser drafts

Issue: [#68](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/68).
Base: `11fad8704dd3e5e54dcaf90151f094e5f2753599`. Checks ran on 1 October
2026 (Auckland), using pinned Node 24.20.0/npm 11.19.0 and Flutter 3.47.2
on an Apple M2 Mac with 16 GiB memory.

Normal entry requires a verified account. Public Community browsing is retained.
The previous-draft card reads the old two-copy recovery format without starting
an editor or seeding a map. It selects the newest valid generation, offers raw
export when neither copy is valid, and never changes either original slot.

Import requires confirmation naming the current account, durable retry storage,
and a Web Lock. The request is scoped to owner and canonical content hash.
Uncertain and late requests retain their UUID; acknowledged imports reopen the
same project. The API checks the account precondition against the actual session,
and App checks the current confirmed account immediately before opening.

## Verification

The implementation's full Web suite passed **237 tests in 31 files**. Web lint,
typecheck, production build and `git diff --check` passed. The parent then ran
full `npm run check` successfully, including contracts/API tests, artwork checks
and shared Dart bridge/build validation. Focused regressions
cover cancellation, damaged/wrong-owner copies, receipt corruption, storage
failure, lost replies, same-account late retry, expired sessions, account changes,
stale content and serialized two-tab imports.

The parent independently ran:

```bash
bash scripts/node-tool.sh npm run build --workspace @journalocracy/api
bash scripts/node-tool.sh node apps/web/scripts/account-authoring-browser-check.mjs
```

The second command used only the isolated loopback `swaybound_test` database,
temporary API/Vite ports **3005/5188**, fictional accounts and temporary local
mail capture. Both **Chromium and WebKit** passed registration/local verification,
signed-out JSON download, no implicit import, cancelled import, confirmed owner
import, database save, reload, and deduplicated reopening. Both raw browser slots
were compared exactly after every operation. Temporary accounts/mail were removed.
Verification links and sessions were kept out of screenshots and logs.

Responsive and dialog browser regressions also passed both engines using
isolated verified transport fixtures. The performance harness completed six
samples on 32×18/3-object and 128×64/256-object maps; it records observations and
does not enforce a performance threshold. Its raw report is
[`performance.json`](performance.json). The existing Issue 50 real journey was
adapted and syntax checked; that entire publication journey was not rerun here.

## UI evidence

- [Chromium: signed-out export](chromium-signed-out-export.png)
- [Chromium: explicit current-account confirmation](chromium-confirm-import.png)
- [Chromium: saved revision after reload](chromium-saved-account-stage.png)
- [WebKit: signed-out export](webkit-signed-out-export.png)
- [WebKit: confirmation](webkit-confirm-import.png)
- [WebKit: saved revision after reload](webkit-saved-account-stage.png)

The parent inspected confirmation and reloaded-editor screenshots. These checks
establish local browser/account persistence. External mail (W02), deployment,
native phone sensors and independent team approval remain separate acceptance.

W03 was subsequently integrated with the verified W01 branch as its PR
prerequisite. The combined auth/App/recovery tests and the real account browser
journey were rerun before pushing this dependency integration.
