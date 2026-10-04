# Wanderfold · Workshop

## Paper presentation and Web identity

Wanderfold remains the displayed product name. This local review restores the
paper presentation from **fda5841**, immediately before the Wanderfold branding
and compact-layout integration in **cffea2c**. The eleven historical application
stylesheets are the visual baseline; small adapters retain newer theme/scene,
forum, version and sensor controls. This replaces the later compact layout.

`src/ui/Brand.tsx` uses `public/traveller-logo-v1.webp`, a generated transparent ink
outline referenced to the 5-1 traveller’s right profile and upper-body outfit.
Two separate CSS lights move near its upper-right corner and stop for reduced motion. Browser/touch icons use the existing
`swaybound.svg`, `swaybound-32.png` and `swaybound-180.png` exports from the **same
master as the mobile launcher**. Compatibility filenames and data keys remain
unchanged. `npm run check:art` verifies those shared generated assets.

Signed-in `/` opens the painted journey; `/projects` opens the private collection.
Signed-out `/` retains account access. Deep-linked projects still require the
confirmed owner. `src/home/JourneyHome.tsx` presents mobile play, Web authoring,
fixed-version phone playtests and community links using existing mobile art.
Its passive scroll listener updates CSS transforms through animation frames;
there is no scroll interception. System reduced-motion settings and the footer's
Reduce motion control remove sticky scenes and scroll animation.

`src/ui/PaperSelect.tsx` replaces every native select with a paper combobox.
Arrow keys, Home/End, typeahead, Enter/Space, Escape, Tab and pointer selection
are supported. Escape closes the list before the owning dialog. Popups stay
inside native/ARIA dialogs and disabled fieldsets prevent changes.

The login illustration (`PaperArch.tsx`) uses a generated transparent paper-and-
gouache image based on the original mobile 5-1 traveller and the existing arch
composition. Its source, exact prompt and hashes are in
`art-source/login-arch-generation.json`. Mobile art
exports and hashes are recorded in `public/journey/manifest.json`. The workshop
illustration reuses the exact 5-1 `hero-0` atlas frame. The journey wardrobe
shows 14 Chapter 5 outfits, with left/front/right views followed by an outfit
change. Buttons and a paper dropdown offer the same views with motion off.
Wardrobe stage names follow the mobile campaign; 5-3 location names and scene
headings match `apps/mobile/assets/levels/nz-scenic-journey.stage.json`. The two
5-4 appearances share the official Beyond the Round Door name, with the cloak
variant labelled separately.
Generated turnaround masters and the raster logo are saved in `art-source/`;
`art-source/generation-log.json` records built-in image_gen prompts, corrections,
references and output hashes. These are reference-based new views, not original
mobile sprite frames or a claim of pixel-identical redraws. Runtime WebP retains
alpha. Learn shares the paper page shell, typography, selected chapter style and
server-confirmed account navigation. See [baseline, screenshots and exact
validation results](../../docs/evidence/2026-10-04-paper-web/README.md).

The paper review now includes main **9fc4672** (PR #134). Its searchable public-map
picker uses the same paper combobox, and new forum filters, recovery prompts and
reported/current content previews retain the spacious paper layout. The leave
dialog emphasizes **Keep editing**; opening a floor edit reveals and focuses the
retained editor once. Draft/session recovery, exact sign-in return destinations,
map/report pagination and immutable report evidence remain main's behavior.
See the [integration checks and screenshots](../../docs/evidence/2026-10-04-paper-web/main-134/README.md).

The paper branch also integrates main **a4adbad** (PRs #124, #135 and #138).
The new Play menu offers computer and phone destinations; saved-map thumbnails,
scene previews, connection picking, universal mechanisms and save-and-continue
retain upstream behavior. New selectors use `PaperSelect`, including automatic
focus and Escape returning from the list to the connection picker. Save status
stays beside Save draft in the project bar; below 900px only its read-only status
and error details remain. Short editor windows scroll category tabs horizontally
and reserve material-list space. Avalanche uses the new waiting/fall-path diagram
in the existing Learn presentation. Viewport hints retain paper styling and use
their existing fixed portal without stale hidden overflow. See the
[integration validation](../../docs/evidence/2026-10-04-paper-web/main-135-138/README.md).

The current React Router workshop separates **Theme** and **Scene** before stage
creation and under **Theme and scene** in the palette. Cave/Alpine/Round Door offer the reviewed 28/29/23
component unions across all their scenes. New stages default to **Glowworm ·
outdoors**. Paper Theatre is Mobile-only: Web creation, switching, lists,
moderation queues, previews and computer play hide it. V1 maps are implicitly
Paper. Direct links show an availability notice before mounting map UI.
Non-Paper maps containing one of the nine retired Paper-only components remain
listed, with editing and play unavailable. Import and recovery reject these
maps without changing the open draft; original recovery copies remain
exportable. A mixed unsupported paste is rejected as a whole. Theme conversion previews
retained components and boundary loss, blocks structural loss and applies as one
undo record. New Alpine sheets use a decorative extending mountain background,
32 columns and default 64 rows; height is editable from 12 to 512 under existing
cell/byte budgets. Legacy Alpine sheets keep their dimensions until explicit
adoption. See [V2 policy](../../docs/SWAYBOUND_LEVEL_V2.md#theme-authoring-and-execution-profiles)
and [verification/evidence](../../docs/evidence/2026-10-03-theme-editor/README.md).

`node apps/web/scripts/theme-authoring-browser-check.mjs` checks the new flows
with isolated account transport fixtures and captures Chromium/WebKit evidence.
Real API, protocol reports and physical phone acceptance are recorded separately.
The [shared-mechanism extension](../../docs/evidence/2026-10-04-shared-theme-mechanisms/README.md)
adds six existing mechanisms to every scene, including theme icons, canvas and
desktop state feedback. `src/art/themed-mechanisms.ts` reads the compiled Dart
snapshot and shares role selection across editor previews and play. Supplemental
atlases load for their required raster roles; wind is drawn from runtime state.
Set `THEME_AUTHORING_EVIDENCE_DIRECTORY` to a new evidence folder when rerunning
the browser script to keep prior records intact.

Issue #140 adds Sway ferry V1/V2 across these scenes and explicit execution
profiles, retaining the universal Tilt elevator. Fixed caps and an extensible
centre share native transparent art between clients; docks and the carriage
are culled independently. Slide flow traces and fall dust replace arrow marks,
with complete fine boundaries visible in play. Run
`UNIVERSAL_COMPONENTS_SCOPE=transport-reaches` with
`scripts/universal-components-browser-check.mjs` and a fresh evidence directory
for the focused nine-scene pass. See [transport/reach verification](../../docs/evidence/2026-10-04-universal-transports-reach-art/README.md).

## Authoring usability (4 October 2026)

The palette keeps search and a compact, horizontally scrolling category row above
an independently scrolling material list. A bordered **Theme and scene** button
includes an expand/collapse indicator. Its settings open directly below the
button in a bounded scroll area, leaving search, categories and materials
available. In shorter windows, expanded palette controls can scroll while the
material list keeps its own visible area. Keyboard navigation scrolls the
focused category fully into view before manual activation.
Theme/Scene settings and full compatibility notes start collapsed.
Details keeps the selected identity visible, explains the action before its
behaviour/activation/connection fields, and groups exact geometry in **Advanced**.
**Connect to…** retains the source selection, highlights compatible destinations,
and previews a link until **Connect** or **Replace connection**. The read-only
preview shares the commit validator; one source may have eight outgoing links in
total. Escape, undo and tool changes cancel the pending selection.

Draft status sits beside **Save draft**; browser recovery is a separate local
copy. Named versions and phone playtests can save and continue inside their own
panels, using only the acknowledged revision/hash. Edits during the save or an
invalidated session stop continuation and preserve the form. Uncertain creation
retries retain the original identity. A secondary action explicitly uses the
current saved revision and excludes unsaved changes.

Creation shows an illustrative Scene preview without changing default map size.
My stages renders full saved-map thumbnails only from hash-checked server
documents, with matching Theme/Scene/revision metadata. Visible cards share an
account-scoped, twenty-map cache with two concurrent reads. Extreme shapes have
a labelled whole-map overview; failed artwork or document reads offer retry
without disabling Open/Archive. These previews do not read browser recovery.

See [design details](../../docs/WEB_OPTIMIZATION_SPEC.md) and
[acceptance evidence](../../docs/evidence/2026-10-04-web-authoring-usability/README.md).

Camera colour/brightness gameplay was retired on 2026-10-02. Legacy documents
remain readable, but camera mechanisms/channels cannot create new shared
snapshots or run in the current Mobile/desktop engine. The workshop palette hides
the two retired devices; existing drafts can still remove them and undo edits.
QR/PIN playtest entry is preserved. See the [retirement evidence](../../docs/evidence/2026-10-02-campus-comic-review/README.md).

Registration and password recovery use Password and Confirm password with
independent Show/Hide controls. New passwords need 8–128 characters, an ASCII
uppercase letter, a lowercase letter and a digit; special characters are
allowed. The live checklist and server use the same policy. Existing-account
sign-in does not apply these creation requirements. Run
`node apps/web/scripts/password-browser-check.mjs` from the prepared root for
isolated Chromium/WebKit confirmation, visibility and responsive-reset checks.
See [password evidence](../../docs/evidence/2026-10-01-passwords/README.md)
and the [approved follow-up plan](../../docs/WEB_AUTHORING_PLAN.md).
Password-reset completion retains its confirmation after the router consumes
the token; see the [PR #116 regression evidence](../../docs/evidence/2026-10-03-reset-confirmation/README.md).

This workspace contains the desktop-first React and TypeScript Web application. Vite provides the local development server and production build.

## Browser navigation (Issue #107)

React Router 8.4.0 Data Mode owns browser history through `createAppRouter` and
`RouterProvider`. `src/router.tsx` composes Workshop, Community and Learn routes;
Community route definitions and validated IDs/version numbers live in
`src/community/navigation.ts`. Existing URLs and the Workshop fallback are retained.
Use `Link` for same-tab application links and `useNavigate` for imperative
navigation. External links, downloads and explicitly separate-tab links retain
their document behavior. Query changes create a new Community page/request
lifetime; Learn follows router hash state. Scroll restoration handles page/history
navigation.

The editor's `useBlocker` waits for the existing `BrowserDraft.flush()` before
leaving. During blocked Back/Forward, React Router restores the current URL and
keeps the editor mounted. **Keep editing** cancels a pending leave; stale recovery
completions cannot navigate afterward. Failed recovery retains the editor;
explicit leave bypasses only that transition. Same-project query/hash changes
retain the model and undo history, while explicit reload/Saved Version restore
creates a fresh editor. Browser refresh/close still uses the existing unload
protection. Account-scoped API clients, session rechecks and server authorization
remain authoritative; no loader/action or persistence rewrite is introduced.

From a prepared checkout, run `npm run test:routing --workspace @journalocracy/web`
and `npm run test:project-navigation --workspace @journalocracy/web` for Chromium
and WebKit navigation checks. `EVIDENCE_DIR` optionally redirects their screenshots.
The routing harness uses fictional intercepted API responses; real API/database
journeys are recorded separately in the [migration evidence](../../docs/evidence/2026-10-03-react-router/README.md).

Community sign-out uses the page's request generation: completion still clears
session access and notifies other views after navigation, but an obsolete page
cannot redirect the user or display a late error. A failed current-page request
keeps private content hidden until **Check connection / session** verifies access.
See the [sign-out follow-up checks and manual acceptance steps](../../docs/evidence/2026-10-03-sign-out-navigation/README.md).

Community posts, replies, floor edits and player reviews share an unsaved-change
guard for links, query changes, history, local form replacement and sign-out.
Same-account session recovery keeps mounted input; confirmed account changes clear
it. Refresh/close uses the native browser warning. A verified review write receipt
advances its revision before a separate feedback refresh, so a failed read cannot
turn into a stale write retry. Community sign-in links preserve the validated
original path, query and floor hash through confirmed sign-in and account callbacks.

Forum search (`q`, displayed `author`, `publication`) lives in the URL. Post
attachments and map filters share a searchable, paginated public-map picker with
fixed-version selection. Administrator content reports show immutable text accepted
with the report alongside the current target; old reports retain a visible evidence
gap. The queue follows every cursor before declaring itself empty.

Run `npm run test:community-recovery --workspace @journalocracy/web` for isolated
Chromium/WebKit recovery, errors, navigation, keyboard and narrow-layout regressions.
It uses an in-memory loopback HTTP fixture and never connects to the application
database. `EVIDENCE_DIR` selects a screenshot directory. Run
`npm run test:community-browser --workspace @journalocracy/web` separately for
real-authentication/PostgreSQL journeys. See the [Community feature protocol](../../docs/SWAYBOUND_COMMUNITY_FEATURES.md)
and [Issue #129 evidence](../../docs/evidence/2026-10-04-community-reliability/README.md).

For first-time setup, start with the [Team Playtest Guide](../../docs/SWAYBOUND_TEAM_PLAYTEST_GUIDE.md#2-prepare-the-web-editor). The current team authoring entry requires a verified local account and backend. Windows/WSL and human acceptance remain separately recorded.

The restored paper editor exposes the project actions above its heading and
keeps palette, canvas and inspector together at 900px and above. The narrow
fallback retains guarded return navigation and draft status, while hiding all
editor actions, including save, versions, playtests and import/export. Widening
to 900px restores those actions and the same editor state. Current recovery,
save-race, version identity and modal focus protection
remain covered by the automated suite. On phones, Learn retains its chapter
index disclosure. Earlier compact-style screenshots are historical, superseded
for presentation by the paper restoration evidence linked above.

`npm run test:ui-polish --workspace @journalocracy/web` runs the isolated
Chromium/WebKit layout, navigation/select contrast, role, dialog and state-retention matrix. Its
fictional API fixtures never contact the running local account service. For a
disposable visual preview after building contracts and the desktop runtime, run
`node apps/web/scripts/ui-polish-preview.mjs` from the prepared repository root
and open `http://127.0.0.1:5198/`. The preview keeps only in-memory fixture data;
`UI_PREVIEW_ROLE=guest` or `admin` selects other role presentations. Stop with
Ctrl+C; ports can be changed with `UI_PREVIEW_PORT` and `UI_PREVIEW_API_PORT`.


The application opens account access, then the signed-in journey; My stages opens the local stage collection. Registration, verification, password recovery, sessions, project creation/listing, revision saves and archive/restore use the real local API. The Canvas workshop retains its palette, inspector, undo/redo, internal clipboard, JSON import/export and browser recovery. The Phone playtest & results panel creates real immutable snapshots of saved revisions, generates QR/PIN access locally, restores tab-scoped access after authenticated confirmation, and displays version-specific client reports. Mobile playtest entry/results are connected. The Community, Author’s desk and Review table use actual local publication APIs; mobile fixed-public-version entry and owner-visible results are also connected. See the [joint local evidence](../../docs/evidence/2026-09-09-publication-api/README.md) for that milestone's checks and limits.

Account access distinguishes public browsing from authenticated author work. Email-bearing accounts verify their address first; username-only accounts can own stages without claiming verified email. The collection and Community header show the server-reported author or administrator role. A protected request that detects an expired session, account switch, or removed moderator authority immediately rechecks `/api/v1/me`; private Community content is hidden during that check. The API remains the authority for every write and private read. See [issue #49 evidence](../../docs/evidence/2026-09-29-issue49/README.md) for browser and direct-request checks.

`EditorModel` provides validated V2 transactions, bounded undo/redo, interpolated brush/line strokes, rectangle/fill/erase, atomic multi-cell placement/movement/deletion, properties, channel bindings, typed signal links, grouped/regional copy/paste and map resizing. `RecoveryStore` provides two local recovery copies through an injected storage adapter; `BrowserDraft` uses an exclusive Web Lock and generation checks to prevent other workshop tabs from silently overwriting a draft. `RemoteDraft` correlates real API acknowledgements through `SaveTracker`, keeps edits made during saves dirty, and preserves conflicting edits. See the [editor engine reference](../../docs/SWAYBOUND_EDITOR_ENGINE.md), [workshop guide](../../docs/SWAYBOUND_WORKSHOP_GUIDE.md) and [account/browser evidence](../../docs/evidence/2026-09-08-account-workshop/README.md).

Every single-selected material exposes a four-arrow move handle; variable
materials also expose permitted edge resize handles, alongside numbered track nodes.
The map bar's **Adjust map size** starts boundary dragging with canvas
**Apply / Cancel**; exact numeric controls live in collapsed **Advanced** settings.
Tilt rail, Pressure island, Sway ferry and Tilt elevator now use version 2
automatic moving Marked Shores: board width and five cells high, retaining input
through an in-area jump. Old editable drafts receive a separate undoable upgrade
and stay dirty until Save draft; immutable versions keep their original content.
Palette, selected-material headings and Scene contents share the same SVG icon
registry. See [direct geometry and moving Shores](../../docs/SWAYBOUND_EDITOR_ENGINE.md#direct-geometry-and-moving-marked-shores).

`VITE_API_ORIGIN` optionally selects another HTTP loopback API origin for isolated local verification; it rejects paths, credentials and remote hosts and defaults to `http://127.0.0.1:3000`. Set it before starting Vite.

Production builds use relative, same-origin API URLs and reject a nonempty
`VITE_API_ORIGIN`. Fastify serves the build, including a content-hashed shared
Dart runtime. Account pages retain all account actions and direct users to
their email inbox.
The Web UI has no local inbox links or development-only mail copy in any mode.
The separate API capture viewer remains a developer/CI utility for isolated
verification and recovery tests; production uses Resend and disables that viewer.
See the [mail UI and CI checks](../../docs/evidence/2026-10-04-paper-web/ci42-and-mail-ui/README.md)
and [deployment configuration and acceptance](../../GUIDE.md). The local-only
`node apps/web/scripts/deployment-browser-check.mjs` checks the actual production
bundle with a dedicated test database; it does not prove public HTTPS or email delivery.

The authorization, identity and project-navigation browser checks accept their
suite-specific `*_EVIDENCE_DIRECTORY` first, then `EVIDENCE_DIR`, then their
existing default directory. Use a fresh output directory to preserve historical
evidence; the path does not need a trailing slash. See the
[deployment/router integration checks](../../docs/evidence/2026-10-04-deployment-merge/README.md).

Use `http://127.0.0.1:5173/` consistently; `localhost` is a different origin. Account drafts have separate owner/project recovery keys. Normal entry no longer opens an anonymous editor. Previous browser drafts remain under their original keys. Their recovery card is shown only in the signed-in collection, where an authenticated account can export the newest valid map (or both damaged raw copies) and must explicitly confirm import. Owner/content-scoped durable request IDs and Web Locks prevent duplicate imports after uncertain responses or simultaneous tabs. Import preserves both original copies. An acknowledged receipt opens the existing account stage on later visits. Recovery and database-save statuses are separate. Unavailable/full storage and cross-tab conflicts remain explicit; JSON export provides a portable copy. Database save does not imply a completed mobile playtest.

The Web uses the three remaining themes and neutral geometry for legacy Pixel
maps or missing artwork. Historical Paper decoration arrays remain in documents
and exports but do not draw on Web. Artwork failures offer retry without a Paper
fallback. Shared Paper source artwork and Mobile exports remain unchanged. See
[retirement verification](../../docs/evidence/2026-10-04-web-paper-retirement/README.md).

Pixel Ruins was removed from the Workshop's available themes on 2026-10-03.
Existing drafts and imported JSON keep their original asset-pack identity and
show a retired-theme label until the author chooses another theme. That choice
uses the normal undo/redo history. Legacy contract validation remains available
to preserve saved documents and hashes; it does not grant runtime support. See
the [theme retirement checks](../../docs/evidence/2026-10-03-retire-pixel-ruins/README.md).

The Web workspace explicitly depends on the local contracts workspace. Development, typecheck, test/watch and build commands compile contracts first, so a fresh checkout does not depend on stale `dist` output.

Web development and production builds also compile the shared Dart game core.
Before these commands, install root npm dependencies with `npm ci`, resolve
`flutter pub get` in `apps/mobile`, and put the pinned Dart SDK on `PATH` or set
`SWAYBOUND_FLUTTER_SDK` to Flutter 3.47.2. The build hooks use Bash; native
PowerShell setup is not supported by those hooks. Run commands from the
repository root in a prepared macOS/Linux shell:

```bash
npm run dev --workspace @journalocracy/web -- --host 127.0.0.1 --port 5173 --strictPort
npm run lint --workspace @journalocracy/web
npm run typecheck --workspace @journalocracy/web
npm run test --workspace @journalocracy/web
npm run build --workspace @journalocracy/web
```

## Learn and contextual guides (Issue #69)

`/learn` is an English public field guide with Editor Guide, Gameplay Basics and
Mechanism Guide. Chapters use stable `/learn#topic-id` links and searchable
content. `src/learn/topics.ts` defines the content and exhaustive catalogue
coverage; catalogue labels, parameter ranges and defaults are read from the
shared contracts. New catalogue kinds need reviewed effect/action/failure copy.
Physical sensor support remains device-dependent; equivalent desktop controls
are not hardware evidence. Proposed mechanisms from design storyboards are not
included as implemented behavior.

The Workshop’s `?` buttons show short focus/hover hints and open the same guide
in a complementary sidebar. The editor stays mounted, preserving the map,
selection, pending dimensions, palette search, camera and undo/redo history.
Escape or Close guide restores focus to the opener; guide chapter navigation
does not navigate the browser away from the stage. Open this chapter in Learn
opens a separate tab. Blank stages open the dismissible first-level checklist; existing maps show a
compact reopen button. Ground, one start and one exit come from the current
document. Preview loading and route completion come from successful production
runtime frames and apply only to the captured document/revision. Account Save
completes only after the active server tracker confirms the current map; local
recovery, pending/failed/conflicting saves and expired sessions cannot complete it.
The explicit Tilt rail practice action replaces the canvas as one Undo edit.
Selected component fields precede the collapsed Map size and boundary controls;
Next width / Next height configure click and palette-drag placement together.
Alpine exposes its reviewed palette, including climbing walls, pitons and
hazards. Its guides describe the compact falling snowball and existing movement
and sensor rules. Avalanche's static schematic marks the source warning, fall
path, landing area and a waiting position outside that path. Learn and contextual
help share this illustration and its accessible scene description.
Help hints use a viewport-bounded fixed portal
inside their owning modal or the editor body.

After preparing contracts and the desktop runtime, run
`node apps/web/scripts/avalanche-help-browser-check.mjs` from the repository root
for Chromium/WebKit checks of the Avalanche diagram in Learn, editor help and
playtest help at 1440, 390 and 360px. It checks label size/geometry, navigation,
guide focus and the player pause/resume boundary using fictional account
responses. `AVALANCHE_HELP_EVIDENCE_DIRECTORY` redirects output; the default
after phase compares the unrelated Folding bridge with the recorded baseline.
See the [before/after evidence](../../docs/evidence/2026-10-04-avalanche-help-diagram/README.md).

Issue #87 browser and engine evidence is in
[the novice authoring report](../../docs/evidence/2026-10-01-issue87/README.md).

Inside the existing desktop playtest modal, `pauseForGuide` cancels an
unconfirmed station, pauses and releases held/equivalent input. Closing help
keeps the run paused until the author explicitly chooses Resume. The guide is
an aside inside that modal, not a second modal. Sensor responder panels call
`openGuide(topicForComponent(entity.kind))` through an `onHelp` callback; they
must keep this pause boundary rather than opening their own navigation surface.

Movement examples were measured through the compiled shared Dart runtime on
flat Paper Theatre terrain: 32 px tiles, 1/120 s steps, no mechanism forces,
zero initial horizontal speed and rightward movement from takeoff to a
same-height landing. Full hold: 94.08 px rise / 115.92 px travel. Release after
one step: 22.04 px rise / 45.52 px travel. These are no-run-up examples, not
maximum running reach; landing geometry and other forces change the result.
Leave clearance margins and play the authored route.

The new `src/learn/` tests cover stable topic links, catalogue completeness,
search, sidebar/focus semantics, checklist, Workshop DOM/state retention and
playtest input release plus explicit resume. Normal Web checks include them.
Browser checks must additionally verify hover/touch help, real viewport
retention, readable artwork and opening/closing help inside the native dialog.

After preparing contracts and the desktop runtime, run
`node apps/web/scripts/help-buttons-browser-check.mjs` from the repository root
for the circular-help regression. Chromium and WebKit measure all nine help
call sites, including every placeable component, the inspector, Saved Versions,
and the desktop player's normal and isolated-inspection headings. Help remains
24 × 24 CSS pixels inside dialogs; ordinary controls retain their own minimum
heights. The check also exercises hints, keyboard focus return and the player's
explicit-resume boundary. `HELP_BUTTON_EVIDENCE_DIRECTORY` redirects its JSON
and screenshots; all account responses use isolated fictional fixtures.

## Local playtesting

**Play → On this computer** opens the current draft in the desktop browser, including
edits not yet saved to the database. It works in the open account project; the runtime itself remains independent
of storage and account writes. A traveller start, exit and valid playable document are
required. The editor commits focused title/property fields before copying the
document. Closing the player retains the draft, selection and undo history;
opening it again copies the latest changes.

Sensor controls default to **Nearby**: eligible, nearby, selected and actively
used input groups expand. Choose an object, pin controls or show all. Held or
focused controls keep their position; all input groups remain mounted, allowing
simultaneous inputs. These display choices never release input. **Stop all sensor
input** remains visible. Linked objects and currently receiving objects are
separate counts, with reception derived from explicit runtime state. Preferences
last for this play session; closing returns focus to **Play**.

Use A/D or Left/Right to move, Space to jump, R to restart, Escape to pause and
E to focus **Sensor controls**. W/Up do not jump. A slider, compass choice,
held tilt direction or pulse starts equivalent input on first operation. The
panel keeps controls and runtime feedback visible; **Action & reach** expands
each object's required action, authored area and shared-channel details.
Only Sensor controls scrolls: the stage, player actions, dialog title and
movement-key footer stay in place, including when the panel is stacked below
the stage in a narrow window. Track position and signed wind input strength are distinct
from hold/calibration completion; bridges report availability after actual
materialization. Per-source Stop and Stop all release input, including aboard
tilt, without a later held-key release restarting it.

New **Folded wind** uses definition version 2 and the full field as its input
area. **Sensor controls** selects an eligible wind and sends input addressed to
that entity, so same-source objects cannot respond to that operation. Horizontal
fields show left/right tilt, vertical fields forward/back tilt, and audio fields
sustained sound. Walking and jumping retain eligible control; leaving, pause,
death and blur clear the owned value. The bridge exposes `eligibleWindIds`,
`controlledWindId` and `selectWind` (`id` or null); targeted input adds `targetId`.
Other control entry points keep their existing semantics. Source-aware direction
and percentage distinguish neutral, missing input and disabled links.

The editor creates `activation: null`, derives the area from width/height, and
changes axis plus a tilt binding in one undoable operation. Sound binding stays.
Legacy winds retain version 1 until the author individually chooses **Upgrade
wind controls**; immutable versions and hashes are preserved.

The collapsed **Advanced tools → Inspect mechanism** opens an optional isolated
preview with cancellation and **Keep result & play**. Other responders are
explicitly outside that preview. Contextual Help cancels unconfirmed inspection,
pauses, clears held input and requires explicit Resume after closing. Leaving
the browser pauses the run and releases input as well. Completion shows attempts, deaths and time
inside the player. Desktop runs do not save account revisions, publish levels,
or send mobile playtest reports. Sensor controls are equivalent inputs;
physical sensor operation still requires a phone. These author controls remain
in the Web editor after the mobile interface moves to one yellow instruction
and direct native input from gold activation marks. Manual sliders, dials and
pulses are not shown in ordinary phone gameplay.

In fixed version-one maps, boarding a sway ferry or tilt elevator reveals live
hold-to-tilt controls. Neutral input starts automatically on boarding; after the departure-ready
message, hold left/right for the ferry or forward/up and back/down for the
elevator. Release returns to neutral without clearing movement keys. Ferries
require landing on shore and boarding again after docking; elevators require
neutral at each stop. Leaving the deck, pausing or losing window focus clears
the input. Vehicle controls use the core's `riddenTransport` support state and
do not open a station transaction. The bridge exposes `transport` commands and
the mechanism's docking, activation bounds and lock-age presentation state.

Version-two moving platforms use the shared per-source sensor controls and their
automatic moving Marked Shore. A new control operation activates an eligible
platform; jumping inside the area retains control. Leaving and re-entering
requires another operation for that platform, while other objects sharing the
source keep their own eligible input. Ferry departure still requires neutral
calibration, and physical carriage still requires standing on the board.

The removable module is `src/desktop-playtest/`. Its only editor connection is
`<DesktopPlaytest readDocument={...} />` in `Workshop.tsx`. It receives a document
reader, with no editor model, storage or account access. `session.ts` owns browser
input/timing, `renderer.ts` owns presentation, and `desktop-runtime/engine.dart`
adapts the existing Mobile `LevelSimulation`, `MechanismStation` and
`EquivalentWorldInput`. Movement, collision and mechanisms are not reimplemented
in TypeScript. `desktop-runtime/main.dart` exposes a JSON command/state bridge;
each opening creates and disposes its own runtime.

`npm run build:desktop-playtest --workspace @journalocracy/web` compiles the
bridge using Dart from the pinned Flutter SDK and Mobile's resolved packages.
Web `predev` and `prebuild` call it automatically. The generated
`public/desktop-playtest/runtime.js` is ignored and copied into the production
site by Vite. When shared Dart source changes during an already-running Vite
session, rerun this build command and reload the browser. CI prepares Flutter
and resolves Mobile's packages before building Web. No dependency was added.

`npm run test:desktop-playtest --workspace @journalocracy/web` runs the pure Dart
adapter checks, builds the browser bundle and runs the compiled-JavaScript
checks against all bundled V2 maps, equivalent station kinds and both live
vehicle kinds. Normal Web tests cover draft isolation, loading, native keyboard
controls, hold/release vehicle input, pause/focus and disposal. CI runs both suites.

For browser acceptance, open `/desktop-runtime/browser-check.html` on the Vite
development server and choose **Run browser checks**. This development-only
entry mounts the real Workshop with an isolated in-memory draft and holds DOM
keyboard events across real animation frames. It covers spike/checkpoint goal
completion, draft/history retention and the North Garden compass crossing.
**Show locked compass scene** keeps that stage open for visual inspection. The
entry is not part of the production build. See the [local verification
record](../../docs/evidence/2026-09-10-desktop-playtest/README.md).

For responsive layout regression, install the Playwright Chromium and WebKit
browsers once with `npx playwright install chromium webkit`, then run
`npm run test:responsive --workspace @journalocracy/web` from the repository root.
The command starts its own Vite server, uses isolated signed-out and empty
community API responses, and checks account/community horizontal overflow at
360, 390, 768, 899, 900, 1280 and 1440 CSS pixels. It also checks that the
Workshop fallback hides editing actions below 900px, guarded return navigation
remains visible, the same editor and actions return at 900px, and the document
does not overflow.
The workshop portion uses owner-bound verified transport fixtures and does not establish real authentication. This browser command is separate from the jsdom unit suite.

For real account entry and previous-draft preservation, build the API and prepare the dedicated `swaybound_test` database, then run `node apps/web/scripts/account-authoring-browser-check.mjs` from the repository root with `TEST_DATABASE_URL` configured. It uses temporary API/Vite ports 3005/5188, fictional accounts and local mail capture; nothing leaves this computer. See [W03 evidence](../../docs/evidence/2026-10-01-account-authoring/README.md).

For the version-identity integration journey, prepare the isolated
`swaybound_test` PostgreSQL database, apply its migrations, and build the API and
Web (including the desktop Dart bridge) as described above. Set
`TEST_DATABASE_URL` to that loopback database; `apps/web/scripts/issue50-browser-journey.mjs`
runs Chromium and automated WebKit against real local API persistence with fresh
verified author and independent moderator accounts. It removes those accounts
afterward. Its stored completion report is deliberately synthetic protocol
evidence, not a phone playthrough. `apps/web/scripts/issue50-performance.mjs`
measures validated representative and maximum maps in Chromium. See the
[issue #50 evidence](../../docs/evidence/2026-09-29-issue50/README.md) for
commands, fixtures, screenshots, measurements and open acceptance items.

To remove this feature: remove the one import and JSX mount from `Workshop.tsx`,
delete `src/desktop-playtest/`, `desktop-runtime/`, and
`scripts/build-desktop-playtest.sh`, remove the desktop build script and its
`predev`/`prebuild` calls and desktop test script, the generated-output ignore
rule, and the desktop compiler/setup/test steps in the JavaScript CI job. Clear generated
`public/desktop-playtest/` before rebuilding. The editor, mobile game and
QR/PIN playtests remain independent.

### Phone snapshots and results

Open **Play → On phone** for QR/PIN, history and results. With unsaved edits,
**Save draft and create phone playtest** saves and creates its 24-hour fixed
snapshot inside the panel. **Use saved revision** explicitly excludes current
edits. Conflicts stop creation. Replacing an active session explicitly revokes
only that map’s previous access; historical results stay attached to their
original revision. The panel polls visible-session results every five seconds
and also provides manual refresh. Closing returns focus to **Play**.

`PlaytestApi` validates owner response metadata/report identity. `PlaytestPanelModel` owns one account/map lifetime, serializes actions, and retains an uncertain creation key/revision for an idempotent retry. `AccessVault` stores credentials and pending attempts only in `sessionStorage`, separately from editor recovery; successful owner reads precede restoration. Account changes invalidate live vaults before React disposal so late responses cannot repopulate cleared access. Unavailable tab storage has an explicit volatile-only warning. A creation retry cannot recover a lost server response’s raw QR/PIN; the UI offers an explicit replacement.

`qrcode` 1.5.4 generates the displayed SVG matrix locally with a four-module quiet zone and medium error correction. Test-only `jsqr` 1.4.0 independently decodes rendered pixel fixtures; it is not imported into the application bundle. Sources, licenses and manual evidence are recorded in [the dependency note](../../docs/SWAYBOUND_QR_DEPENDENCIES.md) and [browser evidence](../../docs/evidence/2026-09-08-playtest-web/README.md). A displayed client report is a client claim, not native-hardware or anti-cheat proof.

## Map artwork and input areas

The canvas shows gold **Marked shores** through its visibility toggle. Select a
sensor and use **Place Marked shore on map** in the inspector to move only its
activation area; click the new top-left tile, or nudge it with arrows while the
placement tool is active. Escape cancels placement. Fixed areas default to 3 × 2
tiles, with an explicit reset for custom dimensions; imported areas and moving
boarding areas retain their authored sizes. Numeric fields are bounded by the
remaining map space. Every completed change uses normal undo/redo.

`editor/view/map-renderer.ts` shares ordinary map drawing across canvas and
thumbnails. Theme renderers read world state without owning collision;
`art/spike-backing.ts` and `art/compass-pose.ts` provide common geometry. Missing
art uses neutral placeholders and retry. The Paper generator now emits only
shared source exports and Mobile constants; it no longer creates Web files.
`npm run check:art` verifies generated bytes, including unchanged Mobile output.

## Account access and management

The signed-out page focuses on sign-in and registration; it no longer displays the historical browser-draft recovery card or the public Community link. Existing Community routes/navigation and signed-in recovery remain available.

Choose **Username**, **Email**, or **Username + email** when registering. Sign in with **Username or email** and a password. Email-bearing registrations verify the supplied email before first sign-in. A username-only account can start authoring immediately, has no public email/verified-email badge, and can later add a recovery address. Usernames contain 3–30 letters/numbers/dots/hyphens/underscores, start with a letter or number, and are case-insensitive.

The collection's **Account settings** link opens `/account`. Add/change a username or email, or change the password, using the current password. A new email stays pending until confirmed from your email inbox; its link lasts one hour. The original login works meanwhile, and confirmation signs sessions out before the new email is used. The account ID and owned stages are retained. Changing password keeps this session and revokes other sessions. **Forgot password?** accepts an email only; recovery is available after that real email has been verified.

## Local community

Use **Publish** on a saved account draft to choose a public byline and submit a
fixed revision. The author desk follows pending, approved, rejected and withdrawn
submissions. `/community` provides anonymous browsing, source/difficulty/search
filters and hash-checked fixed map previews. Configured independent moderators
review submissions, inspect reports and manage blocks after a report closes.
See the [operation and modification guide](../../docs/SWAYBOUND_COMMUNITY_GUIDE.md)
and [browser evidence](../../docs/evidence/2026-09-09-community-web/README.md).

`community/api.ts` rejects mismatched/public-private response identities before
use. `async-state.ts` scopes completions to the mounted account/query lifetime.
`attempt.ts` retains the original submission revision/request/description in
account/draft-scoped tab storage for explicit uncertain retries. Public version
links use ordinary navigation; the map preview shares the existing tile renderer.
No additional runtime or test dependency was introduced.

Web list requests add `excludeAssetPack=paper-theatre-v1`, including author,
moderator, ranking, version and phone history lists. Filtering uses each actual
fixed document before pagination/counts, rather than the Working Draft's current
theme. Direct API access and default results retain Mobile compatibility. Fresh
phone playtests always confirm that any existing active session will be replaced,
because a hidden Mobile-only session may still be active. Idempotent retries keep
their original request and revision.

## Reusable alpine themes (Issue #55)

The editor's **Theme** selector offers **Alpine gouache**; **Scene** offers
**rainy foothills**, **snowline**, **upper mountain** and **climbing wall**. All
four scenes share the reviewed 29-component palette, including climbing walls,
pitons and authored hazards. New Alpine sheets start at 32 × 64 with the
extending background. Legacy sheets retain their dimensions and appearance
until adoption. The optional `mountain-modules-v1` background extends ordinary
maps at a fixed width of 32 columns and a height of 12–512 rows; it adds scenery,
not terrain or collision.

**Open horizontal example · undoable** remains available: rainy foothills opens
the 64 × 18 rain example, while the other Alpine scenes open the 64 × 18 snow
example. If the map changes while the example loads, the replacement is
discarded; Undo restores the previous map. The official full-mountain composition
and camp/summit sequences remain exclusive to Alpine Ascent, and official
mountain masters remain excluded from Web export. See the scope amendment in
[ADR 0004](../../docs/adr/0004-alpine-ascent-and-reusable-themes.md).

The published-map/API support gate is unchanged. Local theme support does not promise remote publication or mobile snapshot support through an unverified service. See [Alpine playtest handoff](../../docs/ALPINE_PLAYTEST.md).

## Saved Versions

**Save draft** writes the mutable account Working Draft. **Saved Versions** opens
named checkpoint history. **Save draft and create version** includes current
edits inside the form; **Use saved revision** explicitly excludes them. With a
clean draft, **Save version** captures its saved revision. Incomplete structurally
valid V2 maps are accepted. Names are limited to 80 characters
and optional notes to 1,000. Each history row shows the capture time, source
revision and a tile thumbnail derived from the fixed hash-checked document.
Selecting it opens the existing pan/zoom preview. **Play here** copies that fixed
version into the existing desktop runtime and still requires playable validation.

**Restore to draft…** requires explicit confirmation. With unsaved edits,
**Save backup version, then restore** saves the current edits and captures a
named backup before restoration; **Discard unsaved edits and restore** explicitly
replaces them. Cancellation changes nothing. A storage conflict or failed recovery
flush blocks restoration: close the panel, export JSON and resolve the recovery
problem. Every previous Saved Version remains available. Phone playtest results
and Approved Versions continue to refer to their original Level Snapshots.

After a lost response, retry the original request. A restore retry acknowledges
the original write; the UI reads the current draft again and only replaces the
editor if revision and content still match. A later database edit or browser
storage conflict leaves the open editor and recovery intact. Pending request IDs
are scoped to the account and draft in tab storage. Unavailable storage produces
an explicit warning, and account changes invalidate late responses.

**Duplicate level** in the editor creates an independent project from the open
map. The same action in Saved Versions copies that exact fixed V1 or V2 document,
including incomplete V2 content, without copying publication or playtest identity.
The current editor stays open and the copy appears in My stages.

The [Saved Versions protocol](../../docs/SWAYBOUND_SAVED_VERSIONS.md) contains the
API contract and database/browser acceptance checklist. New Web regression suites
are under `src/versions/`; no runtime or test dependency was added.

## Large map resource budget

Map size accepts at least 16 × 12 cells, up to 16,384 total cells and 512 KiB
of canonical JSON. Width and height share that budget; the inspector updates
the permitted maximum for each axis when the other changes. Fit map shows the
whole document, including long and tall maps. At less than 12.5% zoom a cached
structural overview replaces detailed artwork; zoom in to inspect individual
mechanisms. The V2 dense format, canonical hashes and fixed snapshot identities
are preserved. See [ADR 0006](../../docs/adr/0006-bound-authoring-by-resource-budget.md).

After building contracts and the desktop runtime, exercise capacity with:

```bash
node packages/contracts/scripts/measure-large-maps.mjs
node apps/web/desktop-runtime/large-map-smoke.mjs
```

Run these commands from the repository root using the pinned Node toolchain.
The compiled-runtime check completes a route at the far map edge for each
extreme aspect ratio and a room with 254 long moving-platform tracks.


## Staged map boundaries

Map size can add space on any side, fit all painted/structural content with a
margin, or accept an exact origin and width/height. **Edit map boundary** adds
eight grid-snapped pointer handles; focus a handle for arrows (one tile),
Shift + arrows (ten tiles), or Escape to cancel. The proposal keeps the current
map, camera and selection until **Apply resize**. Structural loss blocks Apply;
paint loss shows separate terrain/back/front counts and requires confirmation.
A successful resize translates all geometry and uses one undo/redo transaction.
The V2 format and existing immutable snapshots remain unchanged. See the
[workshop guide](../../docs/SWAYBOUND_WORKSHOP_GUIDE.md#build-and-edit) and
[engine details](../../docs/SWAYBOUND_EDITOR_ENGINE.md#map-boundary-windows).

## Direct sensor controls acceptance

After contracts and the shared Dart desktop runtime are built, run
`node apps/web/scripts/sensor-controls-browser-check.mjs`. It starts a strict
loopback Vite on 5193 and intercepts an owner-bound API fixture at 3008; no API
listener, real account, mail or database record is created. Chromium/WebKit
exercise compass, tilt, pulse and aboard transport against the actual compiled
Dart bridge. The held-tilt fixture also checks independent panel scrolling,
fixed player geometry, horizontal overflow and keyboard expansion of object
details across desktop, short/zoom-equivalent and narrow viewports.
Lifecycle edges include explicit synthetic pointercancel/window
blur and boarding key events; raw evidence identifies those boundaries.
This establishes equivalent browser controls, not physical phone sensing.
See [sensor-control and combined regression evidence](../../docs/evidence/2026-10-01-sensor-controls/README.md)
and [independent scrolling and simplified-panel evidence](../../docs/evidence/2026-10-04-sensor-controls-layout/README.md).

For the adjacent Theme/Scene panel, run
`bash scripts/node-tool.sh node apps/web/scripts/theme-panel-browser-check.mjs`.
It serves a separate loopback preview on 5304 with fictional account and draft
fixtures. Chromium and automated WebKit check the button's pointer/keyboard
affordance, panel placement, independent settings/material scrolling, full
visibility of keyboard-focused categories and existing below-900px guidance. Use
`THEME_PANEL_EVIDENCE_DIRECTORY` to select an evidence directory. See the
[combined current-Main evidence](../../docs/evidence/2026-10-04-sensor-controls-layout/main-integration/README.md).

## Account avatars

Account Settings offers the default App icon and all 31 chapter portraits in a
modal with chapter filters, an unsaved preview, Save and Cancel. The server owns
the saved choice; reopening, reloading or signing in again retrieves it. The
shared header and community bylines show circular portraits beside names. Session
broadcasts refresh other tabs; focus/poll checks retrieve a changed account avatar
without replacing an unsaved author-profile draft.

The UI loads 32 versioned 256 × 256 WebP exports (556 KiB total), not the original
PNG gallery. Regenerate/check with `scripts/build-account-avatars.mjs` at the
repository root. For the live Chrome check, run the API at 3013 and Vite at 5183
with `VITE_API_ORIGIN=http://127.0.0.1:3013`, configure only the dedicated loopback
`swaybound_test` database, then run
`node apps/web/scripts/account-avatar-browser-check.mjs` from the root. The script
creates and removes its own fictional identity. See [evidence](../../docs/evidence/2026-10-04-account-avatars/README.md).

### Slide compatibility

Slide reaches use V1 speed-only rightward controls. Bidirectional Slide V2 and
its upgrade action are withdrawn; validation rejects retired V2 snapshots
without modifying their contents. Other Workshop traversal features remain
supported. See [the decision](../../docs/adr/0004-alpine-ascent-and-reusable-themes.md#slide-withdrawal--owner-decision-4-october-2026).
