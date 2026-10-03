# Paper Workshop presentation acceptance — 2 October 2026

The approved presentation plan is implemented in `feat/paper-workshop-ui`,
starting from `f9633a8e37c7782a4d1088ea09a8ef485c78dcdd`. Work was performed in
a separate checkout to preserve the concurrent material-icon and renderer work.
The [optimization specification](../../WEB_OPTIMIZATION_SPEC.md#restrained-presentation-follow-up--2-october-2026)
records the final presentation decisions.

## Delivered changes

The shared palette, type, controls and focus treatment now support compact
collection, account, community, author and moderation pages. My stages puts
creation beside the list and keeps previous browser work behind an explicit
recovery disclosure. Success, failure and action-specific pending states are
distinct. Ready checks use ordinary muted text; unresolved issue counts retain
the error colour.

The editor keeps Save draft, Saved Versions and Play here visible, with File,
Share and Help groups. At 1100px it uses three columns; from 900px to 1099px it
switches mounted Palette/Details panels without losing pending input, selection,
camera or history. Below 900px it retains save status, Save draft, Export JSON
and guarded navigation. Checks remain visible above selected component
properties; Map size is collapsed until requested or boundary editing starts.
Invalid numbers stay visible with an inline explanation.

Saved Versions opens with history and preview, and expands named capture on
request. Dialog headers and close controls stay above independently scrolling
content. Phone playtests explain prerequisites and return unsaved work to the
editor. Publication connects the author-profile prerequisite with the fixed
version submission. Movement-only desktop playtests remove the empty sensor
column. Mobile Learn starts with a collapsed index and focuses the selected
article. Context help escapes clipped panels and retains its pause/resume rules.

API contracts, map formats, save/recovery protocols, project links, publication
permissions and the shared game runtime were retained. No dependency was added.

## Actual checks

Commands below ran from the implementation repository root using the existing
pinned toolchain, through `bash scripts/node-tool.sh`. All completed with exit
code 0. Loopback browser checks used isolated fictional request fixtures.

| Check | Command | Result |
| --- | --- | --- |
| Web lint | `npm run lint --workspace @journalocracy/web` | Passed, including the preview and fixture scripts |
| Web types | `npm run typecheck --workspace @journalocracy/web` | Passed |
| Web unit/integration tests | `npm test --workspace @journalocracy/web` | 53 test files, 382 tests passed |
| Production build | `npm run build --workspace @journalocracy/web` | Passed, including contracts and compiled desktop runtime |
| UI acceptance | `node apps/web/scripts/ui-polish-browser-check.mjs` | Chromium and WebKit passed |
| Responsive regression | `npm run test:responsive --workspace @journalocracy/web` | Chromium and WebKit passed |
| Dialog regression | `node apps/web/scripts/dialog-browser-check.mjs` | Focus, inert background, Escape and canvas isolation passed in both browsers |
| Learn/help regression | `node apps/web/scripts/learn-browser-check.mjs` | Public desktop/mobile Learn, editor retention and compiled runtime help lifecycle passed in both browsers |
| Project navigation | `node apps/web/scripts/project-navigation-browser-check.mjs` | Direct links, clipboard, guarded history, asynchronous recovery, session retry/denial, selected checks and title focus passed in both browsers |
| Password regression | `node apps/web/scripts/password-browser-check.mjs` | Confirmation, visibility, login compatibility and responsive reset passed in both browsers |
| Native browser zoom | Chrome UI, Cmd+= to 125%, then Cmd+0 | Primary controls, dialog scrolling, keyboard focus and focus return passed; default zoom restored |
| Patch formatting | `git diff --check` | Passed |

The build retains Vite's advisory warning for a JavaScript chunk over 500 kB;
it produced the Web bundle successfully. These UI changes do not introduce a
code-splitting or dependency change.

The [UI acceptance report](acceptance-report.json) records 35 layout checks,
26 sampled rendered-text checks and six interaction groups per browser. It
includes 1440×900, 1280×720, 1024×768, 900×600, 899×600, 360×780 and 390×844,
plus both sides of the 1099/1100px sidebar boundary. Public pages have no
horizontal overflow in this matrix. At every editing width checked, the top
controls measure **137 CSS pixels**, below the approved 144px limit. The first
stage card is visible at 1280×720 with the previous-browser-work summary present.

Sampled visible text meets 4.5:1 contrast for ordinary text and 3:1 for large
headings, with no sampled text smaller than 12px. The audit includes selected
palette descriptions and visible keyboard shortcut badges. Hover, selection,
disabled controls and keyboard focus were also inspected in the rendered UI.

Interaction coverage includes switching panels with incomplete numeric input,
search, selection, camera and undo/redo; editing while a save acknowledgement is
held; version preview, failed capture input and retry; dialog focus return;
mobile chapter focus and hash; profile prerequisites; unsaved phone-playtest
return; and Pause/Resume/Return against the compiled desktop runtime. Existing
unit and navigation regressions cover conflicts, failed recovery and guarded
leave behavior. The [Learn report](browser-results.json) includes source/runtime
hashes and observed help lifecycle commands.

## Before and after

Matching baseline screenshots use untouched `f9633a8` Web source with the same
fictional fixture data and desktop runtime. They exclude the parallel working
tree's uncommitted artwork. The [baseline report](baseline-report.json) records
the capture boundary. Desktop pairs use 1280×720; mobile Learn uses 390×844.
Chromium pairs are linked below; matching WebKit files are stored alongside them.

| View | Before | After |
| --- | --- | --- |
| My stages | [Before](before-library-chromium.png) | [After](after-library-chromium.png) |
| Editor | [Before](before-editor-chromium.png) | [After](after-editor-chromium.png) |
| Saved Versions | [Before](before-versions-chromium.png) | [After](after-versions-chromium.png) |
| Phone playtest | [Before](before-phone-chromium.png) | [After](after-phone-chromium.png) |
| Publication | [Before](before-publish-chromium.png) | [After](after-publish-chromium.png) |
| Account | [Before](before-account-chromium.png) | [After](after-account-chromium.png) |
| Community | [Before](before-community-chromium.png) | [After](after-community-chromium.png) |
| Public stage detail | [Before](before-stage-detail-chromium.png) | [After](after-stage-detail-chromium.png) |
| Mobile Learn | [Before](before-learn-mobile-chromium.png) | [After](after-learn-mobile-chromium.png) |

Additional captures show the [1024px sidebar](after-editor-1024x768.png),
[900px editing limit](after-editor-900x600.png), [899px fallback](after-editor-899x600.png),
[mobile sign-in](after-signin-mobile-chromium.png), [moderation](after-moderation-chromium.png),
[review](after-review-chromium.png), [profile prerequisite](after-publish-prerequisite-chromium.png),
[phone results](after-phone-result-chromium.png) and
[movement-only desktop playtest](after-desktop-playtest-chromium.png).

## Evidence boundaries and preview

Visitor, author and administrator data, load/empty/success/failure responses,
versions, submissions and phone results are fictional and isolated. No real
account, email, moderation record, API listener or database record was changed
by the browser checks. This verifies the UI's rendering and client behavior;
it does not establish backend persistence, real publication, email delivery or
physical phone sensor acceptance. The movement-only player runs the existing
compiled Dart bridge; sensor/hardware behavior was not changed.

The automated [125% capture](after-zoom-125-chromium.png) uses a 1024×576 CSS
viewport with device scale 1.25 to model a 1280×720 window at 125% zoom. This
matrix entry is layout emulation. A separate native Chrome check used Cmd+= and
observed the browser's 125% indicator, a 984×626 CSS viewport and device scale
2.5 on the Retina display. [Its report](native-zoom-report.json) confirms all
three primary actions remain reachable and controls measure 136.8 CSS pixels.
The [editor](after-native-zoom-125-editor-chrome.jpg) and
[Saved Versions dialog](after-native-zoom-125-versions-chrome.jpg) captures show
the resulting layout. The close control receives keyboard focus, the dialog
body scrolls independently, and closing returns focus to Saved Versions.
Cmd+0 restored 100% (device scale 2) before closing the temporary Chrome tab.
The native capture precedes the final neutral Ready tint; that follow-up changes
the label colour without changing geometry or focus behavior.

Text auditing samples DOM text and computed styles; it does not assess artwork
inside canvas/SVG or claim a complete accessibility certification.

For disposable visual review, build contracts and the desktop runtime, then run:

```bash
bash scripts/node-tool.sh node apps/web/scripts/ui-polish-preview.mjs
```

Open `http://127.0.0.1:5198/`. The adapter serves in-memory fictional author data
at port 5199 and never connects to the real account service. `UI_PREVIEW_ROLE`
can select `guest` or `admin` at startup. This is a layout preview with a bounded
fixture API; unsupported production workflows are not a backend test. Stop with
Ctrl+C. To rerun browser checks into this evidence directory, use each script's
`*_EVIDENCE_DIRECTORY` option documented in its source; the project-navigation
option expects a trailing slash.
