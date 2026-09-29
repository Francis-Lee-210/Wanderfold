# Issue #50: version identity and integrated Web acceptance

## Source and environment

The feature branch started at latest `main` commit `21adeadc89a3155402e4e984ad74aeed06e7c0f4`; the tested implementation is commit `0eb107534732bc61e5d3137e597aa368c9e0ecde`. Checks ran on Windows 11 with Node 24.21.0, npm 11.19.0, Flutter 3.47.5, local PostgreSQL 17.11 on `127.0.0.1:55450`, Playwright Chromium 153.0.8010.12 and automated WebKit 26.6. Web ran at 1440 × 900 CSS pixels. Test accounts, captures and database content were isolated to `swaybound_test`; the journey removed its own accounts. The screenshots hide one-use QR/PIN credentials.

## Integrated browser journey

`node apps/web/scripts/issue50-browser-journey.mjs` passed in Chromium and automated WebKit against real Fastify/PostgreSQL, with a fresh verified author and a different server-configured moderator. Each run created a Working Draft through the browser, imported a playable map, searched and placed a component, resized from 32 × 18 to 34 × 18, saved revision 2, opened the real desktop runtime, created a fixed phone snapshot, submitted saved revision 2, approved it from the moderator account, and opened Approved Version 1. The author then saved a changed revision 3. The API still returned the same playtest snapshot hash and a structurally identical public version response. The panel showed the revision 2 result beside the revision 3 Working Draft warning.

The result in this journey is a deliberately **synthetic client protocol report** sent through a real playtest result grant and stored by the real API. It verifies version binding and the browser's client-report label; it does not demonstrate phone gameplay, physical sensors or anti-cheat protection. The desktop runtime was opened in both browsers; the script does not claim goal completion.

Screenshots: [Chromium Working Draft](chromium-working-draft.png), [browser playtest](chromium-browser-playtest.png), [fixed phone snapshot](chromium-fixed-phone-snapshot.png), [Submission](chromium-fixed-submission.png), [Approved Version](chromium-approved-version.png), [result after later edit](chromium-result-after-draft-edit.png). The corresponding `webkit-*.png` files record the same automated WebKit states. WebKit here is not device Safari.

## W01–W14 acceptance matrix

All rows refer to source revision `0eb1075` unless a linked owning-issue record names an earlier source. “Win/C+W” means this Windows run plus Chromium and automated WebKit; “Win/unit+DB” means the current Web tests and the isolated real PostgreSQL integration suite. A Pass is limited to the observations and supporting checks named in its row.

| ID | Source revision | Environment | Scenario | Observed result and evidence | Status |
| --- | --- | --- | --- | --- | --- |
| W01 | `0eb1075` | Win/unit+DB; C+W owner browser | Category/search/tab identity | Workshop tests cover cross-category names, empty search, keyboard tabs and unchanged selection/history; [#43 browser evidence](../2026-09-29-pr52-workshop/README.md) shows category and search states. | Pass |
| W02 | `0eb1075` | Win/unit+DB; C+W owner browser | Tool shortcuts and exclusions | Workshop tests cover V/B/L/R/F/E/H, text/composition, palette/modal/runtime guards and shortcut history; [#43 browser evidence](../2026-09-29-pr52-workshop/README.md) covers keyboard undo/redo. | Pass |
| W03 | `0eb1075` | Win/unit+DB; C+W owner browser | Blocked shrinking | Workshop tests identify component, track and travelling-area blockers without mutation; [resize preview evidence](../2026-09-29-pr52-workshop/README.md). | Pass |
| W04 | `0eb1075` | Win/unit+DB | Crop counts, cancel, undo/redo | Workshop resize tests cover each layer count, cancel, confirmed single edit and exact undo/redo. | Pass |
| W05 | `0eb1075` | Win/unit+DB; C+W journey | Bounds and stale/no-op apply | Workshop tests cover invalid, unchanged and stale confirmation behavior; browser journey applied a valid expansion. | Pass |
| W06 | `0eb1075` | Win/unit+DB; C+W owner browser and journey | Palette drag identity/geometry | Workshop tests cover zoom/pan, moving existing spawn/goal IDs, invalid geometry, release/cancel and click compatibility; [#45 browser evidence](../2026-09-29-pr52-workshop/README.md) and this journey cover real palette gestures. | Pass |
| W07 | `0eb1075` | Win/C+W automation | Responsive pages and zoom | `npm run test:responsive --workspace @journalocracy/web` passed; [#46 evidence](../2026-09-29-issue46-responsive/README.md) covers 360/390/768/899/900/1280/1440 and equivalent 200% layout widths. Literal browser UI zoom at 200% remains unrun. | Not run |
| W08 | `0eb1075` | Win/C+W automation | Dialog focus and safe cancel | `node apps/web/scripts/dialog-browser-check.mjs` passed in both engines; [#47 evidence](../2026-09-29-issue47/README.md) covers inert background, focus return and Escape. | Pass |
| W09 | `0eb1075` | Win/unit+DB | Recovery, conflict and fixed retry | RemoteDraft, PlaytestPanelModel and PublicationPanel tests cover failure, late save, conflict and original-revision retry; API integration verifies revision conflict. [#47 evidence](../2026-09-29-issue47/README.md). | Pass |
| W10 | `0eb1075` | Win/C+W real API/DB | Draft edit after phone snapshot | Browser journey saved revision 3 after snapshot/result for revision 2; snapshot hash and result snapshot ID stayed fixed; [Chromium result](chromium-result-after-draft-edit.png), [WebKit result](webkit-result-after-draft-edit.png). Synthetic client report only. | Pass |
| W11 | `0eb1075` | Win/C+W real API/DB; API integration | Fixed submission, moderation and public immutability | Independent moderator approved the browser submission; public response stayed byte-for-byte equivalent after later draft save. `publication-http-smoke.mjs` and `publications.test.ts` passed rejection, resubmission, report, hiding/blocking and ownership conflicts. | Pass |
| W12 | `0eb1075` | Win/C+W real API/DB; API integration | Local registration and verification | `auth-browser-check.mjs` passed real captured-mail verification and sign-in in both engines; auth integration tests cover invalid/expired links, send failures and neutral replies. [#48 evidence](../2026-09-29-issue48/). | Pass |
| W13 | `0eb1075` | Win/C+W real API/DB; API integration | Local password recovery | `auth-browser-check.mjs` passed reset in both engines; auth integration tests cover invalid/expired tokens, neutral replies and session revocation. [#48 evidence](../2026-09-29-issue48/). | Pass |
| W14 | `0eb1075` | Win/C+W mocked navigation; real API/DB | Author/admin access | `npm run test:authorization --workspace @journalocracy/web` passed UI states in both engines; 46 PostgreSQL integration tests included direct ownership, moderation, self-review, report conflict and expired-session requests. [#49 evidence](../2026-09-29-issue49/README.md). | Pass |

O01 external email and O02 public hosting: **Not enabled — optional**. Physical-phone QR/PIN play, device Safari and physical-sensor results: **Not run**. These are separate cross-end checks, not evidence provided by a mobile layout or a synthetic report. W07's literal zoom check remains a required open item before all W01–W14 can be called accepted.

## Performance baseline and proposed budgets

The [script](../../../apps/web/scripts/issue50-performance.mjs) validates both fixtures as playable V2 documents before import. The representative map is 32 × 18, 3 objects and 13,711 JSON bytes. The maximum map is contract-valid at 128 × 64, 256 objects and 222,542 JSON bytes; its object placement avoids overlap and remains below the 512 KiB contract limit. Each run used three fresh-page samples after three category warm-ups. `performance.json` and `performance-after-repeat.json` record the issue branch; `performance-baseline.json` and `performance-baseline-repeat.json` record clean `main` at `21adead`. All use the same Windows hardware, headless Chromium 153, 1440 × 900 viewport, Vite development mode and fixtures. Response times include Playwright automation; frame gaps are `requestAnimationFrame` observations. Raw files retain every sample and build identity.

| Action | Representative baseline / issue branch median range (ms) | Maximum baseline / issue branch median range (ms) | Proposed response budget, representative / maximum (ms) |
| --- | ---: | ---: | ---: |
| Category | 55–57 / 57–58 | 111–112 / 110–115 | 90 / 180 |
| Paint | 189–190 / 173–175 | 297–298 / 299–304 | 300 / 450 |
| Drag preview | 124–125 / 125–126 | 155–158 / 156–157 | 200 / 250 |
| Resize preview | 116–118 / 118 | 134 / 133–134 | 200 / 220 |
| Undo | 49 / 48–49 | 66 / 65–66 | 100 / 130 |
| Open preview | 48–49 / 50 | 59 / 56–59 | 100 / 180 |

Across both runs the largest observed action frame gap was 16.8 ms on the representative map and 66.7 ms on the maximum map. Proposed frame-gap budget: at most **100 ms** during these scripted interactions. The largest apparent shifts in individual three-sample runs did not repeat consistently: the pooled ranges overlap, and the issue changes do not implement a new paint/drag/resize path. The measurements do not establish a performance defect or prove every workload is stall-free. These numeric budgets were derived from the baseline before any performance change; **owner/reviewer acceptance is still required before claiming performance acceptance**.

## Commands and limits

- `npm ci`; `flutter pub get`; Web lint, typecheck, test and build passed. Final focused version-label tests: 11 passed.
- `npm run check` passed after temporarily normalizing generated art/contract fixture files to LF in this Windows checkout: Web 206, API 8 and contracts 45 tests, plus lint, typecheck and production builds. The generated files were restored afterward; this is a checkout line-ending workaround, not a source change.
- Real `swaybound_test` Prisma migrations applied; direct API integration run passed 46 tests. `node apps/api/scripts/publication-http-smoke.mjs` passed against real loopback HTTP/PostgreSQL.
- `npm run test:responsive --workspace @journalocracy/web`, `node apps/web/scripts/dialog-browser-check.mjs`, `npm run test:authorization --workspace @journalocracy/web`, `node --env-file=.env.local apps/web/scripts/auth-browser-check.mjs`, and the new issue #50 journey passed in Chromium and automated WebKit as applicable.
- `node apps/web/scripts/issue50-performance.mjs` passed for both fixtures over three samples in each of two branch runs and two clean-main runs.

No physical phone, device Safari, external mail service or public deployment was available to this local evidence run. The performance budgets and W07 literal zoom scenario need reviewer follow-up; keep issue #50 open until those acceptance items are resolved.
