# README and English guide verification — 4 October 2026

**Scope of this record:** the command results and screenshots below belong to
earlier documentation editions. The **#142/#145 documentation follow-up** and
subsequent source-refresh sections record prose-only updates for which no tests,
builds, browser sessions or automated document checks were run. Earlier results
must not be presented as verification of that follow-up or the combined product.

## Source and scope

Documentation work on `docs/102-update-README`, the existing branch for
[PR #131](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/pull/131).
The original author's commit `17195116aad9314e499c788df018a86a841d5e3c` remains
in the ancestry. Main was fast-forwarded to `1bd0071`, then merged into this branch
without conflicts by local merge `720ae09`. The author subsequently pushed
`ca7db18ae123baf5862af11fa76866d9e87f6f3a`; local merge `02e0ddd` also preserves
that commit. Its removal of retired labs and setup wording are reflected in the
updated README. No rebase, amend or force-push was used.

The full application suites ran on `720ae09` plus documentation edits. The later
merge changes only README prose; the application tree is identical. Final
documentation/link checks cover `02e0ddd` plus the completed local edits. They do
not cover the unmerged Mobile PR #142, inspected separately at `90862d8`.
No application behavior, dependency lockfile or production configuration was
changed by the documentation update. Display copy and English captions in the
historical interactive documentation were translated; original art was retained.

## Commands and results

Environment: macOS, Node 24.20.0 / npm 11.19.0, Flutter 3.47.2 / Dart 3.13.2.
The following commands ran from the repository root. The selected Node `bin`
directory was on PATH and `SWAYBOUND_FLUTTER_SDK` selected the installed pinned SDK.

| Command | Actual result |
| --- | --- |
| `npm ci --no-audit --no-fund` | Passed; optional `fsevents` install-script warning retained, with no policy change |
| `bash scripts/flutter-tool.sh pub get --enforce-lockfile` | Passed; lockfile unchanged |
| `npm run check` | Passed: local-service tests 7; Web tests 1,310 across 101 files; API tests 75 across 15 files; contracts tests 84; asset/audio consistency, lint, typechecking and production builds passed |
| `npm run build` | Passed after Flutter dependencies and SDK/cache access were available; the final full check also included builds |
| `bash scripts/flutter-tool.sh analyze --no-pub` | Passed: no issues |
| `bash scripts/flutter-tool.sh test --no-pub` | Passed: 1,297 passed, 4 skipped; skips remain unverified |
| `git diff --check` | Passed |
| `git merge-base --is-ancestor 17195116aad9314e499c788df018a86a841d5e3c HEAD` | Passed: original author's commit retained |
| `git merge-base --is-ancestor ca7db18ae123baf5862af11fa76866d9e87f6f3a HEAD` | Passed: later author commit retained |
| `git merge-base --is-ancestor 1bd0071 HEAD` | Passed: inspected main included |
| `curl --fail --silent --show-error --max-time 25 https://wanderfold.app/api/v1/health` | Passed: `{"status":"ok"}` |
| `curl --fail --silent --show-error --max-time 25 https://wanderfold.app/api/v1/ready` | Passed: `{"status":"ready","mail":"available"}` |

Initial full-check/build attempts encountered restricted SDK/Prisma cache writes
and an unresolved Flutter package graph. After preparing dependencies and allowing
normal cache access, the final executions exited zero. No test assertions or
product code were changed to obtain these results. Network probes required
normal network access after the restricted shell could not resolve the hostname.

## Documentation checks

Ad hoc review checks, not new application tests:

- All 576 checked local links in the 28 changed/new Markdown and HTML files resolve;
  Markdown anchors resolve and fenced command blocks are balanced. Directory and external links are separate
  from Markdown anchor checks.
- The tracked Markdown/HTML/text scan leaves Chinese only in the preserved
  bilingual/reference records listed in [language notes](../../DOCUMENTATION_LANGUAGE.md).
  Original image lettering and structured source/provenance data are outside that
  prose pass. Existing user-authored browser notes are retained.
- All mechanism-review JavaScript parses. Comparison against the pre-edit source
  preserves the 19 catalogue entries, 38 proposal keys, 19 response IDs, eight
  sketch IDs, option/recommendation IDs, asset paths and historical level arrays.
- Six translated HTML pages loaded in Playwright 1.63.0 using an isolated headless
  instance of the installed Google Chrome at 1440 × 1000. They had English DOM
  display text and no JavaScript page errors. The original bilingual Glowworm
  gallery was preserved and is not counted as a translated page.
- The mechanism review rendered all 19 cards; search for M01 returned one item,
  and its feedback-summary dialog opened with English text. Round two rendered
  19 responses and eight sketches; the enlarged concept opened and closed.
- Visible artwork was allowed to decode before final screenshots. Original SVG
  lettering remains visible alongside English captions and image alternatives.

The pinned Playwright Chromium executable was absent. The documentation check
used installed Chrome instead; it does not claim the pinned Chromium/WebKit
application-acceptance matrix passed.

## Screenshots

These show documentation rendering, not gameplay acceptance:

- [Mechanism review](mechanisms.png)
- [Round-two review](mechanisms-round-two.png)
- [Original concept with English caption](mechanism-concept.png)
- [Art-style gallery](style-gallery.png)
- [Alpine concepts](alpine-gallery.png)
- [Historical round-door concepts](round-door-gallery.png)
- [Story-art review](story-gallery.png)

## Not verified by this update

- Physical Android/iPhone playthroughs, acoustic reliability, permissions,
  haptics, device performance and PR #142's latest local changes.
- The application Playwright acceptance matrix and real-PostgreSQL integration
  suite; these remain separate commands in the test guide.
- A fresh Docker image, new deployment, new cloud resources, live account mail
  delivery, or a new Web-to-phone completion/result round trip.
- Whether the public deployment has the same SHA as this local source. Health
  and readiness responses do not establish that identity or full acceptance.

The walkthrough and test matrices state expected behavior grounded in source;
this record states only checks actually performed during the documentation work.

## Audience and outage-fallback follow-up — 4 October 2026

The README now addresses assessors and first-time users. Its recommended-route
section retains concrete installation and first-session steps. Its local-testing
section explains how to continue assessment when the public website is unavailable.
The former deployment runbook is now a deployed-service user walkthrough; its
secret-variable list, hosting settings, migrations and release/rollback operations
have been removed. Related link labels were updated.

The linked guides were checked for the following coverage:

| Reader need | Document coverage |
| --- | --- |
| First source download / an existing downloaded copy | Complete-repository instructions and correct command working directories |
| Android/iPhone installation | Pinned SDK, official platform setup references, device preparation, debug/profile distinction, APK install and Xcode signing |
| Successful first launch | Expected Home actions, first movement/checkpoint trial, ferry input and offline campaign |
| Permissions and listening stages | Camera/PIN alternative, microphone permission, quiet readiness, recovery and stage-specific calibration table |
| Hosted Web/Mobile interaction | Account, valid saved map, computer playtest, QR/PIN, matching snapshot and returned completion |
| Website outage | Offline Mobile, local Web/API/inbox, local accounts and local phone test sessions |
| Local device connection | Android ADB reverse before the local build; iOS Simulator on the backend Mac; explicit physical-iPhone loopback limitation |
| Return to the public service | Stop the local app, remove Android reverse mapping, rebuild without the local override and create a public session |
| Finish assessment | Result template, automated-check prerequisites and service/database shutdown preserving data |

Connection instructions were checked against `workshop_endpoint.dart`, the
Flutter/Node wrappers, `local-db.py`, `local-services.mjs` and application setup
references. Platform-tool installation links were checked against official Flutter
and PostgreSQL documentation. No deployment settings or credentials were needed
for these document edits.

Follow-up verification: the local-link/anchor checker passed 572 links across
28 Markdown/HTML files; 24 inbound links to changed-document anchors also passed.
All 17 shell examples in README, the installation guide, local guide and deployed
walkthrough passed `bash -n` syntax checking. The former deployment instructions
were checked for removal, and `git diff --check` passed. The earlier counts above
belong to the initial documentation edition.

This follow-up changed prose and command examples only. The examples were not
executed as a new installation, and the full application suites and physical-device
round trip were not rerun. Earlier test results remain scoped to their recorded
run, rather than being presented as new outage-fallback acceptance.

## #142/#145 documentation follow-up — 4 October 2026

The owner requested documentation aligned with both PRs for assessor reproduction
and explicitly requested **no testing** for this follow-up. Work remained on the
existing `docs/102-update-README` branch. Product PRs were read, not merged by
this documentation task, and application code was not edited.

### Source references

- #142 was read at `d779e17dab0fd118928bd5ec4fb00bdb0a13d2be`; GitHub subsequently
  reported it merged as `e95029ea13a53344782f5d63066aee8c40b4e481`.
- #145 was read at `f35761d32d5da30937deb76a9ea8e5e03bfbc21f`, including its
  `b4d6661` legacy Pixel repair. It remained open at this source review. The
  guide targets the final main revision integrating both PRs, not either isolated
  feature branch or the README branch's older application tree.
- A fresh fetch of #131's branch still returned jvan809's latest commit
  `ca7db18ae123baf5862af11fa76866d9e87f6f3a`. It and original commit `1719511`
  remain preserved by the existing local history described above. No new author
  commit was found at that fetch, and no history was rewritten.

The review used PR descriptions and `git show`/`git grep` source reads. Relevant
sources included Web authoring policy, theme fields, empty-sheet creation,
Inspector placement controls, availability guards, playtest panel/result labels,
Mobile playtest entry/result controls, campaign notice/gallery routing, shared
Slide definitions, and music-aware microphone capture. Earlier story-route
sources continue to define the required Sky Tower → CG05 → orchard → 5-4 order.

### Documentation changes

- README and installation/deployed/local guides now link to a common source
  baseline and distinguish a repository merge, installed app and Web/API deployment.
- The beginner Web recipe specifies a 32 × 18 Glowworm outdoors map: Earth in
  rows 15–17, Traveller start at (2, 14), Exit light at (29, 14), exact palette/
  placement tools, readiness, save acknowledgement and browser completion.
- The phone journey includes On phone, Create playtest, Create phone playtest,
  Load playtest, Play verified snapshot, result retry labels and Refresh results,
  with expected matching revision/snapshot identity.
- Compatibility covers the three themes/eight scenes, Web-only Paper retirement,
  existing Pixel support, preserved data and the withdrawn Slide component
  definition version 2. It does not confuse that component with V2 level documents.
- The full walkthrough describes the entry notice, Android gallery/menu changes,
  six rightward Slide reaches, initial quiet measurement plus music restoration,
  and remaining device limitations. At the owner's follow-up request, **Keep
  quiet 2s / Stay quiet for 2 s** explicitly means staying as quiet as possible
  until preparation finishes, with the reminder repeated in listening stages.
- Local outage instructions reuse the same beginner map and final integrated
  source; Git-only revision commands are separated from ZIP instructions.
  Android USB and iOS Simulator networking boundaries remain explicit.
- Design/language notes use the same source boundary. The deployed-service
  walkthrough remains for users and contains no deployment credentials or hosting
  configuration instructions.

### Verification boundary

**Tests/builds/manual device sessions: not run, as requested.** No dependency
installation, browser or endpoint probe, link-check script, syntax check or full
suite was performed for this follow-up. Prose was read back against the cited
source. No new screenshot or runtime acceptance result is claimed. The beginner
map is a source-grounded instruction, not a newly executed playthrough.

The unresolved Android 2-3 unsolicited Take a breath report and physical acoustic,
haptic, repeated native handoff and frame-pacing acceptance remain disclosed.
The website's deployed revision was not verified. The detailed guide provides
expected outcomes and a result template for the assessor's actual run.

## #145 main-integration source refresh — 4 October 2026

After the owner reported a new #145 commit, the branch was fetched again and
read at **`206fce52af83337238e80b20291ed7ef9b404fd3`**. Its merge parents are
`f35761d` and main `e95029e`. GitHub reported #145 still open at this review.
This supersedes the earlier guide's statement that the inspected #145 source
did not include #142's final changes: this new revision includes them.

Source comparison shows that Mobile, contracts and the sensor-package tree IDs
match main `e95029e`. The integration retains Paper's Web-only retirement,
legacy Pixel support and #142's rightward-only V1 Slide. It also brings in the
updated Web theme-settings and browser sensor-panel layouts. These are source
observations, not newly executed product checks.

The shared test guide now records the new full SHA and distinguishes an explicit
review build of this integrated PR from the final main submission build. README
and the linked guides explain:

- **Theme and scene** expands directly below its palette button, with its own
  scrolling settings; materials scroll separately and categories use a horizontal
  row with keyboard navigation.
- Browser sensor feedback remains visible while detailed instructions and area
  information are under **Action & reach**. Focus mechanism, Show all controls,
  Pin, Stop all sensor input and the optional isolated preview are explained.
- The beginner map remains movement-only, so it correctly has no sensor panel.
  The retained three themes/eight scenes, new-stage recipe and physical microphone
  quiet-preparation instructions remain applicable.

Only source reads, Git metadata inspection and Markdown edits were performed.
**No tests, builds, browser/device sessions or automated document checks ran.**
The PR author's recorded focused results were not rerun or claimed as this
task's results. This documentation task did not merge #145, deploy a service,
replace the installed app, or commit/push its documentation changes.

## PR publication preparation — 4 October 2026

The owner subsequently authorized committing, pushing and submitting the work
using the repository PR format. Documentation commit `a840aee` records the 41
reviewed files, including seven earlier documentation screenshots. The existing
open PR #131 and branch `docs/102-update-README` are retained. The original
jvan809 commits `1719511` and `ca7db18` remain in history.

Current main `e95029e` was integrated with a normal merge after that documentation
commit. Git reported a clean automatic merge with no conflicts. The resulting
application, package, script, workflow and contribution-guideline content has
no difference from that main revision; the PR's changes remain documentation,
historical documentation display copy and its evidence. #145 was not merged by
this task; its inspected `206fce5` source remains the documented Web dependency.

The PR title and description follow `.github/PULL_REQUEST_TEMPLATE.md`, retaining
all nine headings and nine checklist statements. Earlier testing is explicitly
dated and scoped above. **No local tests, builds, browser/device runs or automated
documentation checks were repeated for publication**, respecting the owner's
instruction. New-head CI and independent teammate review remain separate gates.
No force-push, author-history rewrite, production deployment or device update is
part of this publication.
