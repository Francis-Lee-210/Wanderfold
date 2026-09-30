# Issue #50: version identity and integrated Web acceptance

## Review correction: 2026-09-30

**The four original `performance*.json` files in this directory are historical, superseded measurements, not current performance-acceptance evidence.** Review of PR #59 identified a shared animation-frame sampler that could survive into later measurements, a desktop check that accepted the dialog shell before the runtime loaded, and manually transcribed median ranges that did not match the JSON. The old comparison table and frame-gap conclusions have been withdrawn. Do not infer a regression, an improvement, or budget acceptance from those files.

The corrected scripts use measurement version 2. Every action owns its frame samples and cancels its callback in `finally`. Both the journey and the benchmark require session UI, actual pixels drawn to the playable canvas, and no dialog error. The journey also blocks `desktop-playtest/runtime.js` in a fresh context and requires that attempt to fail. These changes affect test instrumentation, not the game's runtime or persistence contracts.

The original screenshots and the historical matrix below remain attributed to the original source and environment. In particular, the old desktop step only asserted the dialog shell; it did **not** establish successful runtime loading. The corrected full journey, new desktop captures and all four performance runs must be recorded before resolving the corresponding review conversations. A passing helper test or an earlier CI run is not a substitute for those reruns.

## Original source and environment

The feature branch started at `main` commit `21adeadc89a3155402e4e984ad74aeed06e7c0f4`; the original tested implementation is commit `0eb107534732bc61e5d3137e597aa368c9e0ecde`. The original author reported checks on Windows 11 with Node 24.21.0, npm 11.19.0, Flutter 3.47.5, local PostgreSQL 17.11 on `127.0.0.1:55450`, Playwright Chromium 153.0.8010.12 and automated WebKit 26.6. Web ran at 1440 × 900 CSS pixels. Test accounts, captures and database content were isolated to `swaybound_test`; the journey removed its own accounts. The screenshots hide one-use QR/PIN credentials.

## Original integrated browser journey

The original `node apps/web/scripts/issue50-browser-journey.mjs` run was reported as passing in Chromium and automated WebKit against real Fastify/PostgreSQL, with a fresh verified author and a different server-configured moderator. Each run created a Working Draft through the browser, imported a playable map, searched and placed a component, resized from 32 × 18 to 34 × 18, saved revision 2, opened the desktop playtest dialog, created a fixed phone snapshot, submitted saved revision 2, approved it from the moderator account, and opened Approved Version 1. The author then saved a changed revision 3. The API returned the same playtest snapshot hash and a structurally identical public version response. The panel showed the revision 2 result beside the revision 3 Working Draft warning.

The result is a deliberately **synthetic client protocol report** sent through a real playtest result grant and stored by the real API. It verifies version binding and the browser's client-report label; it does not demonstrate phone gameplay, physical sensors or anti-cheat protection. The original desktop assertion was insufficient to establish runtime readiness; neither the original nor the corrected opening check claims goal completion.

Historical screenshots: [Chromium Working Draft](chromium-working-draft.png), [desktop dialog capture](chromium-browser-playtest.png), [fixed phone snapshot](chromium-fixed-phone-snapshot.png), [Submission](chromium-fixed-submission.png), [Approved Version](chromium-approved-version.png), [result after later edit](chromium-result-after-draft-edit.png). The corresponding `webkit-*.png` files record the original automated WebKit states. WebKit here is not device Safari.

## Historical W01–W14 acceptance matrix

All rows refer to source revision `0eb1075` unless a linked owning-issue record names an earlier source. “Win/C+W” means the original Windows run plus Chromium and automated WebKit; “Win/unit+DB” means that revision's Web tests and isolated real PostgreSQL integration suite. A Pass is limited to the original observations and supporting checks named in its row; it does not certify the revised scripts or resolve the review corrections above.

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
| W11 | `0eb1075` | Win/C+W real API/DB; API integration | Fixed submission, moderation and public immutability | Independent moderator approved the browser submission; the parsed public response stayed structurally identical after later draft save. `publication-http-smoke.mjs` and `publications.test.ts` passed rejection, resubmission, report, hiding/blocking and ownership conflicts. | Pass |
| W12 | `0eb1075` | Win/C+W real API/DB; API integration | Local registration and verification | `auth-browser-check.mjs` passed real captured-mail verification and sign-in in both engines; auth integration tests cover invalid/expired links, send failures and neutral replies. [#48 evidence](../2026-09-29-issue48/). | Pass |
| W13 | `0eb1075` | Win/C+W real API/DB; API integration | Local password recovery | `auth-browser-check.mjs` passed reset in both engines; auth integration tests cover invalid/expired tokens, neutral replies and session revocation. [#48 evidence](../2026-09-29-issue48/). | Pass |
| W14 | `0eb1075` | Win/C+W mocked navigation; real API/DB | Author/admin access | `npm run test:authorization --workspace @journalocracy/web` passed UI states in both engines; 46 PostgreSQL integration tests included direct ownership, moderation, self-review, report conflict and expired-session requests. [#49 evidence](../2026-09-29-issue49/README.md). | Pass |

O01 external email and O02 public hosting: **Not enabled, optional**. Physical-phone QR/PIN play, device Safari and physical-sensor results: **Not run**. These are separate cross-end checks, not evidence provided by a mobile layout or a synthetic report. W07's literal zoom check remains a required open item before all W01–W14 can be called accepted.

## Corrected measurement procedure

The [benchmark](../../../apps/web/scripts/issue50-performance.mjs) validates both fixtures as playable V2 documents before import. The representative map is 32 × 18 with 3 objects and 13,711 JSON bytes; the maximum map is 128 × 64 with 256 objects and 222,542 JSON bytes. Each run uses three fresh-page samples after three category warm-ups, and records 120 idle animation callbacks separately from the isolated action samplers.

Use the **same corrected harness** for two runs against clean baseline `21adeadc89a3155402e4e984ad74aeed06e7c0f4` and two against one fixed PR revision, on the same machine and dependency versions. `ISSUE50_WEB_ROOT` selects the application's checkout, while the script itself stays in the corrected PR checkout. Both applications need their desktop runtime built. `ISSUE50_PERFORMANCE_OUTPUT` selects each output file. Keep the baseline and PR working trees otherwise unchanged.

Save the four fresh files to a separate evidence directory, then generate their table:

```bash
node apps/web/scripts/issue50-performance-summary.mjs /path/to/new-evidence > /path/to/new-evidence/performance-summary.md
```

The required filenames are `performance-baseline.json`, `performance-baseline-repeat.json`, `performance.json`, and `performance-after-repeat.json`. The generator requires measurement version 2, the same harness SHA-256 and environment, complete fixture samples, and consistent source revisions. It deliberately rejects the original files in this directory. Attach or commit the regenerated raw files and generated summary together, identifying the successful run and tested source; do not replace old measurements with invented values or merely change their version field.

Each displayed range is the minimum–maximum of the two **per-run medians**; each median is the middle of three sorted samples. Display endpoints are rounded to one decimal place only after aggregation. For example, the original representative baseline Paint medians were 175.6 and 189.6 ms, not the previously stated 189–190 ms. Correct arithmetic alone cannot repair contaminated instrumentation, so that example is not renewed performance evidence.

Response times include automation. The corrected preview metric includes session readiness, canvas rendering and a two-frame error-settling check; it is **not comparable to the original dialog-shell metric**. The previous response and 100 ms frame-gap budget proposals remain unaccepted and need reconsideration against valid measurements. The scripts collect observations; they do not enforce numeric budgets or establish statistical significance.

## Review regression checks

Run the focused dependency-free summary checks and the browser helper checks using the repository's prepared Node/Playwright environment:

```bash
node --test apps/web/scripts/issue50-performance-summary.check.mjs
npx playwright install chromium
node --test apps/web/scripts/issue50-browser-utils.check.mjs
```

On 2026-09-30, the review sandbox ran both files together: **13 tests passed, 0 failed, 0 skipped**. The eight browser tests cover consecutive and failed measurement cleanup, late callbacks, empty measurements, dialog-shell rejection, unpainted canvas rejection, rendered canvas readiness and caught runtime errors. Five summary tests cover the reported median discrepancy and rejection of superseded or incompatible evidence.

That sandbox used Node 22.16.0, Chromium 144.0.7559.96 and bundled Playwright core `1.57.0-beta-1764944708000`, with `CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium`. It did not have the repository's pinned SDK/dependency environment, Flutter or PostgreSQL. These are helper-level results with browser fixtures, **not** a rerun of the complete application, the real runtime, the PostgreSQL journey or the four performance measurements. Full checks must be reported against the final PR revision separately.

For the corrected real journey, prepare the isolated database and application builds as described in the Web README, then run:

```bash
ISSUE50_EVIDENCE_DIRECTORY=/path/to/new-evidence node apps/web/scripts/issue50-browser-journey.mjs
```

The new screenshots must come from successful Chromium and WebKit runs that also pass the blocked-runtime negative check. No desktop goal completion or native-phone result is implied.

## Original commands and remaining acceptance

The original author reported `npm ci`, `flutter pub get`, Web lint/typecheck/test/build, 11 focused version-label tests, and `npm run check` with Web 206, API 8 and contracts 45 tests plus production builds. Generated art/fixture files were temporarily normalized to LF for the Windows checks and restored afterward. The author also reported 46 real PostgreSQL integration tests, `publication-http-smoke.mjs`, and the responsive, dialog, authorization and account browser checks as passing. Those results remain associated with the original source, not the review-fix commits.

The original performance scripts exited successfully, but their results have been superseded for the reasons above. Keep issue #50 open for literal browser UI zoom and explicit numeric-budget acceptance, even after the PR's corrected evidence and review requirements are satisfied. No physical phone, device Safari, external mail service or public deployment is verified by this record.
