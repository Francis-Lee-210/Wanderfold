# Wanderfold Web brand verification — 3 October 2026

The Web uses **Wanderfold · Workshop** with a shared, static folded-book mark,
the approved blank-page introduction, metadata and generated download names.
The compact layout, functional action names and existing data/protocol names
remain intact. No mobile source/icons, package versions, lockfiles or public
API/data formats change in this brand commit.

## Source and environment

- Execution-time GitHub main: `29b2f2e7eb5c82a0f8db96b2e4dc13294e36fe41`.
- Separate branch: `feat/wanderfold-web-brand`.
- Existing compact UI `c421de1` was cherry-picked as `52d562f`; brand changes
  form the subsequent independent commit.
- Node 24.20.0, npm 11.19.0, Flutter 3.47.2 / Dart 3.13.2 on macOS arm64.
- Browser checks use isolated fictional visitor/author/moderator transports.
  They do not contact a real account, database, mail provider or phone.
- Before images use unchanged `52d562f` Web source in a temporary snapshot.
  The same fixture supplies after images; the acceptance flow additionally
  exercises edits, saves and retries. All 22 paired PNGs have matching sizes.

## Checks and actual results

Commands run from the prepared repository root. The shared SDK was selected
with `SWAYBOUND_FLUTTER_SDK` pointing to the existing pinned project toolchain.
`EVIDENCE` below denotes this directory's absolute path. For subsequent
navigation runs, set `PROJECT_NAVIGATION_EVIDENCE_DIRECTORY` to this path with
a trailing slash to avoid overwriting historical screenshots.

| Command | Result |
| --- | --- |
| `bash scripts/node-tool.sh npm run check` | Initial default-concurrency run: 383/384 Web tests passed; existing contextual-guide routing test exceeded its 5-second limit. API 11 and contracts 63 passed; build was not reached. |
| `VITEST_MAX_WORKERS=1 bash scripts/node-tool.sh npm run check` | Passed: 7 local-service, 384 Web, 11 API and 63 contract tests; artwork drift checks, lint, typecheck and all builds. No timeout or application behavior changed. See [complete log](full-check.txt). |
| `bash scripts/node-tool.sh npm run test:desktop-playtest --workspace @journalocracy/web` | Passed 38 Dart adapter checks; compiled JS checks across 20 V2 maps, 17 mechanism stations and both vehicles, including movement, pause/lifecycle, cavern/alpine/round-door maps. |
| `UI_POLISH_EVIDENCE_DIRECTORY="$EVIDENCE" bash scripts/node-tool.sh node apps/web/scripts/ui-polish-browser-check.mjs` | Chromium and WebKit passed: each 35 layout observations, 26 rendered readability observations, no contrast or under-12px text findings. See [report](acceptance-report.json). |
| `bash scripts/node-tool.sh node apps/web/scripts/responsive-browser-check.mjs` | Both engines passed sign-in, registration, recovery, new-password and community layouts at 360/390/768/899/900/1024/1280/1440px; editor state and canvas retained across 900/899px. |
| `PASSWORD_EVIDENCE_DIRECTORY="$EVIDENCE" bash scripts/node-tool.sh node apps/web/scripts/password-browser-check.mjs` | Both engines passed confirmation mismatch/no request, independent Show/Hide, local signup notice, login compatibility and mobile reset. |
| `DIALOG_EVIDENCE_DIRECTORY="$EVIDENCE" bash scripts/node-tool.sh node apps/web/scripts/dialog-browser-check.mjs` | Both engines passed focus trapping/return, inert background, Escape and canvas shortcut isolation. |
| `LEARN_EVIDENCE_DIRECTORY="$EVIDENCE" bash scripts/node-tool.sh node apps/web/scripts/learn-browser-check.mjs` | Both engines passed public desktop/mobile Learn, topic links/search, contextual-help retention/focus, pause/input release and explicit resume using the compiled Dart runtime. See [report](browser-results.json). |
| `bash scripts/node-tool.sh node apps/web/scripts/project-navigation-browser-check.mjs` | Both engines passed direct links, navigation/clipboard, save/recovery guards, history, expired/wrong-account rejection, selection checks and title focus. Screenshots captured by this run were moved here and historical files restored. |
| `bash scripts/node-tool.sh npm run lint --workspace @journalocracy/web` and `git diff --check` | Passed after the final browser-script corrections. |

The UI matrix covers 1440×900, 1280×720, 1024×768, 900×600, 899×600,
360×780 and 390×844, plus the 1100/1099 sidebar boundary and 125% zoom layout
equivalent. The first stage card remains visible at 1280×720; editor controls
fit within the existing 144px top budget. Save-during-edit, failed/successful
version capture, dialog focus, role navigation and map/history retention pass.

The fixed-date synthetic phone capability had expired before this run. The
fixture now creates a current timestamp and exactly the existing capability
lifetime, preserving real expiry checks and stable historical draft dates.
An intermediate run exhausted disk while temporary snapshots included large
unrelated assets; only this task's temporary files were removed. Final checks
completed with sufficient space. The production build retains the existing
large-chunk advisory; it does not fail the build.

## Visual evidence

- [Before account introduction](before-signin-desktop-chromium.png) /
  [After account introduction](after-signin-desktop-chromium.png), 1280×720.
- [Before mobile introduction](before-signin-mobile-chromium.png) /
  [After mobile introduction](after-signin-mobile-chromium.png), 360×780.
- [Before collection](before-library-chromium.png) /
  [After collection](after-library-chromium.png), 1280×720.
- [Before editor](before-editor-chromium.png) /
  [After editor](after-editor-chromium.png), 1280×720.
- [Versions](after-versions-webkit.png), [Community](after-community-webkit.png),
  [Learn](after-learn-mobile-webkit.png), [review](after-review-webkit.png).
- [16/32/64/128px mark comparison](../../../art/brand/previews/wanderfold-small-light-dark.png).
  Visual inspection confirms distinct page frames/spine at 16px and the blue
  edge at 32px. Generator check verifies 41 exports; all 35 original
  mobile/legacy exports retain their hashes.

A separate in-app browser inspection confirmed the accessible brand name,
primary editor actions and shared help header. Closing help restores focus
to its opener. The disposable preview is available at
`http://127.0.0.1:5204/` while its process is running; it contains fictional data.

## Deployment PR #110 integration

The current deployment candidate is `f05eb9765be07866a18bfe276abdb52975e7449e`.
Integration is checked in an isolated sparse copy, keeping deployment changes
out of the independent brand commit. Three actual conflicts in `App.tsx`,
`AuthGate.tsx` and `ProjectLibrary.tsx` were resolved by retaining compact
headers, focus/activity state and Wanderfold copy while applying PR #110's
environment-specific mail behavior. The remaining Web deployment changes
merged automatically; the dense boundary test keeps its 15-second limit.

The merged source passed 47 focused tests and the actual production build.
Chromium/WebKit each passed development and production runs, with 11 account
and three mail cases per run. Production hides the local inbox, retains
real-inbox/spam/delivery-delay guidance and makes same-origin API requests.
`/assets/desktop-runtime-cdd1cb7091c3b898.js` returned 200 and rendered the
compiled Dart canvas. A fixture-backed draft save reached revision 4.
Development retains the loopback API and local inbox guidance.

See [integration commands and scope](deployment-integration/README.md),
[final browser results](deployment-integration/results.json),
[resolved Web policy patch](deployment-integration/deployment-web-policy.patch)
and [three-file resolution against PR #110](deployment-integration/conflict-resolution-against-pr110.patch).
The reviewable fixture script is saved alongside that evidence; copy it back
under `apps/web/scripts/` in a prepared merged tree to rerun it. Patches are
handoff artifacts; neither PR #110 nor the brand branch was externally merged.
This verification does not constitute real database/mail delivery, cloud
deployment or physical-device acceptance.
