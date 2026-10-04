# Wanderfold Mobile UI Redesign Guide

This guide turns the owner's Mobile redesign plan into an implementation and
acceptance specification. The intended result is a painted, single-screen Home,
the **Wanderfold** name and launcher icon, comfortable translucent touch controls,
a dedicated control editor, and consistent menus across the application.

**Status:** Local implementation delivered for owner review, 4 October 2026.
HOME-C01 v1 was selected on 3 October. Home, branding, floating controls,
preferences v3, the static Controls editor and shared menu styling are now
implemented. Section 14 records the selected tuning, actual validation and
rollback checkpoints. Physical-phone visual/motion/comfort and upgrade acceptance
remain pending; this is not a release or completed independent review.

- Tracking issue: [#117](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/117).
- Primary owner: `RIOne1`.
- Proposed priority: Medium. Initial planning state: Backlog; this does not claim
  that a Project board field has been changed.
- Inspected baseline: `0910d013986c38a8c148d33bd8bea3f93ca92785`, matching the
  fetched `origin/main` when the guide was prepared.
- Issue and implementation branch: `feat/117-wanderfold-mobile-ui`. The guide
  and subsequent application changes use this same branch.

The owner's requested features are requirements. Items explicitly called
**proposed** are implementation or design choices to review during development;
their values are not measured comfort or performance results.

## 1 Scope and existing behavior

The four work areas are Home presentation/navigation, Mobile branding, gameplay
controls and their Settings editor, and menu consistency. Preserve the existing
campaign, workshop/public workflows and recovery semantics while changing how
players reach and operate them.

The inspected baseline Home in `apps/mobile/lib/main.dart` used a scrollable column, a
geometric emblem and several direct entries. Its `ThumbControls` rendered labelled
Left/Right/Jump buttons; the Alpine page adds separate Climb Up/Down controls.
Scenic 5-3 already substitutes Interact for Jump. These are inspected source
facts, not a new runtime usability assessment.

Baseline Settings applied and saved all changes immediately. They expose shared control
size, edge spacing, vertical lift, mirroring and Tap to hold controls, alongside
motion/audio/haptic settings. The requested control editor introduces a different
transaction: preview first, then explicitly Save. This change must be implemented
deliberately rather than placing Save above controls that still write on every edit.

| Existing owner or source | Use in this work |
| --- | --- |
| `apps/mobile/lib/main.dart` | Home, landscape application shell, route observer and incoming-link coordination. |
| `apps/mobile/lib/presentation/paper_theme.dart` and `paper_palette.dart` | Shared typography, colors and theme foundations. |
| `apps/mobile/lib/gameplay/level_menu.dart` | Existing paper frame, button roles, scrolling and menu replacement behavior. |
| `apps/mobile/lib/gameplay/thumb_controls.dart` | Shared control presentation; replace the old visible button layout coherently. |
| `apps/mobile/lib/gameplay/input/touch_input_adapter.dart` and `player_input_aggregator.dart` | Pointer ownership and the existing movement input boundary. |
| `apps/mobile/lib/gameplay/level_screen.dart` | Ordinary maps, custom-map climbing, HUD and lifecycle release. |
| `apps/mobile/lib/gameplay/glowworm/glowworm_page.dart` | Official 5-1 integration. |
| `apps/mobile/lib/gameplay/alpine/alpine_page.dart` | Official 5-2 horizontal/climb intent and separate climb buttons. |
| `apps/mobile/lib/gameplay/scenic/scenic_page.dart` | Official 5-3 Interact, scene/transport ownership and transitions. |
| `apps/mobile/lib/gameplay/round_door/round_door_page.dart` | Official 5-4 controls and existing lifecycle rules. |
| `apps/mobile/lib/preferences/` | Versioned preferences, serialized persistence, recovery and Settings UI. |
| `apps/mobile/lib/gameplay/glowworm/gouache_assets.dart` and `gouache_scene.dart` | Existing painted art and first-region composition to reuse for the preview. |
| `packages/swaybound_sensors/` | Existing foreground native motion bridge. |
| `scripts/generate-brand.mjs` and `art/brand/` | Existing reproducible branding sources and exports. |

These entry points were checked against the verified implementation baseline. No project
Flutter/Dart skill was installed during the initial planning pass. Skills are
now available; the first Home concept/layout pass uses imagegen and the project
`flutter-build-responsive-layout` skill. Its general orientation advice does not
override this repository's landscape requirement. Read matching installed skills
before subsequent Flutter/Dart work; do not install skills as part of this issue.

### Authority and coordination

`CONTRIBUTING.md` and the repository's domain/issue-tracker guidance apply. The
historical First Release MVP and Implementation Guide describe an earlier
placeholder-art milestone and explicitly exclude final branding/parallax. The
owner's current request commissions this later redesign, consistent with the
already delivered Chapter 5 artwork; do not present it as an original MVP
requirement or silently rewrite those historical documents. No current course
brief or rubric was checked for this planning task.

Retain the accepted ADR boundaries: deterministic kinematic movement (ADR 0001),
official 5-1 composition/identity (ADRs 0002–0003), authored-wall climbing in
5-2 (ADR 0004), and the shared runtime/campaign rules for the round-door stage
(ADR 0005). New touch presentation does not authorize new physics, public
capabilities or changes to level documents.

Coordinate with #90 (campus comic), #91 (scenic 5-3), #104 (campaign stories)
and #114 (Mobile cleanup). In particular, #114 protects tutorial-cue position,
appearance, trigger conditions and feedback. Preserve those cues here. If a cue
explicitly teaches a retired arrow button and needs new wording, record the
specific conflict and resolve that limited instruction change before altering
the protected visual; avoid a general tutorial redraw. Respect any experiment
retirement accepted in the current cleanup baseline without recreating entries.

## 2 Home artwork and motion

Home should introduce the current painted world, with a watercolor background
and the recognizable 5-1 traveller. Preserve the traveller's existing proportions,
costume and identity; an approved Home pose may be derived from that identity.
Keep the menu readable over both bright and dark parts of the composition.

Reserve quiet painted space for the **Wanderfold** title and the complete primary
menu. Concept paintings contain no baked-in title or menu text; render those as
separate UI so they remain readable, accessible and adaptable to the SafeArea.

Prepare separable background, middle-ground/traveller and foreground layers
where needed. Reuse approved assets where their composition works; new Home
masters and their provenance now live in `art/wanderfold-mobile-ui/production/`. Keep prompts, sources, selection decisions,
crop/alpha bounds and export provenance traceable. Do not stretch an existing
scene to match a phone or include rasterized menu text in artwork.

The requested lens effect is interpreted as **subtle depth parallax** driven by
phone motion left/right/up/down. This interpretation is proposed; true optical
refraction or a special shader is not yet selected or required. Visual review
should confirm the result before adding more complex rendering.

Use a neutral landscape grip, filtered motion and bounded layer offsets.
Background, traveller and foreground may respond at different depths. The
navigation plane stays fixed: buttons do not drift, distort or change their hit
targets as the phone moves. Leave sufficient overscan to avoid exposed borders,
blank corners or clipped traveller art. Strong shaking must not amplify offsets
without a bound.

Home motion has a clear visibility owner. Start only while Home is the current
foreground route, after any access requirement has been satisfied; stop and
release before opening another route, backgrounding or disposal. Its decorative
session cannot share ownership with gameplay capture. Use only the required
motion channel, without microphone, camera or location acquisition. If platform
copy needs to explain this new motion use, update it accurately during
implementation.

Missing hardware, denied access, stale/invalid readings and reduced motion all
produce a complete static composition. Respect both the saved reduced-motion
preference and the operating system setting. Access denial cannot block entering
the campaign. Confirm coordinate alignment on both landscape orientations and
both platforms; simulator motion is not physical-device evidence.

## 3 A Home menu that fits on one screen

The owner requires watercolor styling for the primary menu buttons, with a clear,
distinctive botanical outline such as curling vines and leaves. Keep the middle
quiet for native text, retain comfortable hit targets, and provide visible pressed,
focused and disabled states. The border is decoration, never an irregular hit area.

All primary Home choices must fit in the landscape SafeArea. Home has no paging,
swipe carousel or vertical scroll required to reach an action. Reducing the number
of primary entries is the main layout solution; tiny text or touch targets are
not an acceptable substitute.

The following hierarchy is a proposal, with Home as level one. Exact labels can
be refined without hiding a retained capability.

```text
Home
  Play Official Levels
    Journey and stage details
    Existing unlocked story replay
  Workshop
    Published stages
      Stage details and public results
    Enter workshop playtest
      Scan QR, enter PIN or open an accepted link
      Snapshot details and existing result/retry flows
  Settings
    Controls
    Audio and feedback
    Motion and other retained preferences
  More
    Retained help and information
    Development tools in debug builds only
```

Settings → Controls is a second-level page within Settings. With Home counted
as level one, that route is the third screen in the navigation tree. It must
occupy the whole screen rather than remain embedded in a Settings scroll view.

Keep the offline journey primary. Workshop remains a clearly discoverable path
to QR/PIN testing, satisfying the existing requirement that Home provides access
to level testing even when its detailed options move into a submenu. The current
Begin fixture, Sensor Studio and Movement Test Room can be grouped under debug
tools; their availability must not leak into release builds.

Reserve a consistent navigation region in the painted composition. Remove or
shorten nonessential descriptions before sacrificing primary actions. At small
landscape heights and large text sizes, adapt grouping/spacing and the artwork's
share of the screen. Route notices and link errors should occupy a bounded
notice or a clear secondary surface, with their existing dismiss/retry behavior;
they cannot grow Home beyond the screen.

Incoming links must retain validation and safe deferral while a level is active.
Moving an entry into Workshop must not break the root-route observer, launch
arbitrary content or bypass snapshot/version/hash validation. Back returns to the
correct parent, and closing Settings opened from Pause leaves gameplay paused.

## 4 Wanderfold name and launcher icon

Use **Wanderfold** as the visible Mobile name. Audit Home, the application title,
installed launcher labels and Mobile-facing product copy for obsolete branding.
The main title or wordmark displayed on the Home screen must read **Wanderfold**,
replacing **Swaybound**; changing only the launcher label is insufficient.
The Home title has a clear painted outline. Replace its letter **o** with a
luminous orb inspired by the 5-1 guiding light, with a contrasting rim and bright
core that remain visible against the light background. This applies specifically
to the Home wordmark, not the launcher label or technical spelling. Preserve the
complete semantic label **Wanderfold** for assistive technology.
Internal Dart types, historical documents and technical identifiers do not need
a blanket rename to achieve the display-name change.

Verified platform entry points are the iOS `CFBundleDisplayName` in
`apps/mobile/ios/Runner/Info.plist`, the Android application label in
`apps/mobile/android/app/src/main/AndroidManifest.xml`, the iOS AppIcon catalog
and Android launcher resources. Review any other user-visible metadata while
keeping installation identity stable.

The current iOS application bundle identifier is
`nz.ac.auckland.cs734.swaybound`; the Android application ID is
`nz.ac.auckland.cs734.journalocracy_mobile`. Preserve both. Also preserve the
accepted `swaybound` link scheme, supported URLs, storage directories and
campaign/story identities. A renamed app must update over the existing install,
not become a separate application with empty progress. Changing these technical
identities would require separate scope and migration decisions.

Develop the new icon in the approved painted direction. A 5-1 traveller/fold/light
motif was selected for the local implementation candidate in Section 14; final launcher visual acceptance is pending. Compare small silhouettes,
light/dark launcher contexts and common platform masks before approval. Export
the required current platform sizes from an editable master; retain source and
provenance. Determine adaptive/round variants from the actual Android resource
configuration and verify their crops rather than assuming a square preview proves
launcher quality.

`scripts/generate-brand.mjs` currently writes Mobile icons, shared brand files
and Web icons together. Its existing `--check` participates in `npm run
check:art`. Design a Mobile-specific export path or explicit export targets so
the new icon is reproducible, a later check does not restore Swaybound icons, and
Web assets do not change incidentally. Do not hand-replace generated PNGs while
leaving the source generator inconsistent. The implemented export boundary is recorded in Section 14 and the production README.

## 5 Joystick behavior

### Default regions and pointer ownership

Split the usable gameplay SafeArea into a movement half and an action half. In
the default layout, movement is on the left and the action button on the right.
HUD/menu elements and system gesture insets are excluded from movement capture.

An eligible movement touch creates a floating translucent joystick near that
finger. Clamp its visible base and usable travel to the movement half. The knob
tracks displacement from the base, within a defined radius. A touch at an edge
must remain neutral initially: calculate intent relative to the accepted touch
origin, or require deliberate movement before activating a clamped stick.

**Proposed follow policy:** the base begins near touch-down and stays stable
within the stick radius; when the finger moves beyond that radius, the base may
follow within the movement half while retaining the current direction. The knob
follows the finger throughout. Moving the base to every sample would erase
displacement and is not the intended behavior. Select the exact follow threshold
during device review. Release returns to neutral and hides or softly dismisses
the floating stick; reduced motion avoids unnecessary dismissal animation.

One pointer owns movement and one owns the action. Assign roles on touch-down
and retain them until release/cancel. A movement finger crossing the midpoint
does not become Jump, Interact or a new button press. Clamp travel or produce
neutral outside the accepted region according to the selected policy. Extra
fingers cannot steal an active owner. Touching an empty part of the action half
does not press the fixed action button.

Ordinary held mode releases on finger-up. A fresh movement/action touch is needed
after pause, focus loss, backgrounding, death/retry, region handoff, Settings or
layout changes. Clear pending action edges as well as held state; a previous
touch cannot resume the character after a panel closes.

### Horizontal semicircles outside official 5-2

After the neutral dead zone, displacement in the left semicircle means horizontal
left; displacement in the right semicircle means horizontal right. Do not restrict
ordinary movement to narrow left/right wedges: diagonal motion still selects
its horizontal semicircle. Exactly vertical displacement with no horizontal
component remains neutral under the proposed boundary rule.

Feed the existing horizontal intent and movement tuning. Joystick distance does
not introduce analog walking speed, acceleration changes or new physics unless
separately requested. Up/down do not emit climb intent in 5-1, 5-3 or 5-4.

### Four equal sectors in official 5-2

Alpine Ascent uses four 90-degree sectors centred on the cardinal directions.
Screen-space positive `dy` points down. Let `(dx, dy)` be displacement after the
dead zone; the proposed deterministic rule is:

| Condition | Sector | Intent |
| --- | --- | --- |
| `abs(dx) >= abs(dy)` and `dx < 0` | Left | Horizontal left; climb neutral. |
| `abs(dx) >= abs(dy)` and `dx > 0` | Right | Horizontal right; climb neutral. |
| `abs(dy) > abs(dx)` and `dy < 0` | Up | Climb up; horizontal neutral. |
| `abs(dy) > abs(dx)` and `dy > 0` | Down | Climb down; horizontal neutral. |
| Inside the neutral dead zone | Centre | Both intents neutral. |

The equality rule gives exact diagonal boundaries to horizontal sectors. A small
documented hysteresis may retain the previous sector near a boundary to avoid
chatter; test every entry/exit direction. Dead-zone radius and hysteresis width
are tuning choices, not fixed user requirements. Record selected values after
real-phone testing. Select only one sector at a time.

The current Alpine climb intent uses negative for up and positive for down.
Translate the new sectors into that existing boundary. Authored-wall contact,
verified mantling support, piton protection and fall behavior still determine
whether climbing occurs. An upward gesture away from a wall cannot cause flight.
Remove the separate visible CLIMB UP/DOWN buttons once this path is verified.

Keyboard W/S or Up/Down climbing remains available. Ordinary custom maps can
also contain supported climb walls: retain their current climb affordance or
provide an explicit context-sensitive replacement. The official 5-2 exception
must not remove climbing from those maps or silently enable it in other official
stages.

### Tap to hold and accessibility

The new held joystick is the default, while the existing Tap to hold preference
and its accessibility purpose must survive migration. **Proposed toggle mode:**
a deliberate directional gesture latches its selected direction; choosing the
same direction again releases it, another direction replaces it, and all lifecycle
barriers clear it. Provide semantic directional actions independent of precision
dragging, including Alpine up/down. Existing jump toggle behavior remains
available in that mode; scenic Interact is always momentary.

Validate that proposal against current accessibility tests and physical use before
delivery. Visual removal of button text does not remove semantic names, states or
enabled actions. Maintain a visible selected/held state and a clearly discoverable
release action when toggle mode is enabled.

## 6 The fixed circular action button

Render a translucent circular button with no visible word label. Ordinary Jump
has a clear upward arrow. In 5-3 replace that arrow with a distinct interaction glyph;
a simple hand/contact symbol is proposed for selection. Do not reuse an upward
arrow that suggests a jump in the scenic stage.

The button is fixed during gameplay. Press, hold and release preserve short/long
jump behavior, jump buffering and existing eligibility. Movement and Jump can
operate simultaneously with two fingers. The joystick never generates a Jump
edge merely by crossing a region boundary.

In 5-3 the action calls the existing contextual Interact flow, without jump or
continuous auto-repeat from a long press. Scene/transport/cinematic owners still
control eligibility. Clear input when a committed cinematic/transition requires
it, while avoiding unintended cancellation of ordinary movement simply because
the second finger touched the action. Preserve the safe no-jump/no-trap route,
rowing behavior and its existing hardware fallback.

Use meaningful semantic names such as Jump and Interact even though the visual
label is absent. Opacity changes affect paint, not hit testing. Keep enough
contrast in both the arrow/icon and circular boundary to find the control over the
snow, cave and night scenes.

## 7 Full-screen Controls editor

Open Settings → Controls as a dedicated landscape page. It contains a static
5-1 scene preview, adjustment tools and a persistent Save/Undo/Back action area.
These three actions use the existing Chapter 5 pause/return appearance, with
Save as the primary action and navigation/reversal as secondary actions.

### Static scene and adjustment tools

Reuse the first 5-1 **pasture** scene's approved background and foreground. A
stationary traveller may establish control scale. Draw only the required scenery;
omit mechanisms, hazards, activation marks and movement. This is a presentation
preview with no game tick, collision, capture, audio acquisition, checkpoints,
unlock or result writes. Do not edit the live 5-1 map to remove its content.

Show the same control renderer used in gameplay at the selected sizes/opacities.
Place movement-side size/opacity controls near the joystick and action-side
size/opacity controls near the circular button, with readable paper backing where
needed. Sliders include clear values and can be operated without hitting the
preview control. On short screens, a compact inspector may scroll while the
preview and Save/Undo/Back remain accessible; this is a secondary page, so it
does not violate Home's no-scroll requirement.

| Control setting | Required behavior |
| --- | --- |
| Joystick size | Independent bounded adjustment, accurately represented in preview and gameplay. |
| Joystick opacity | Independent bounded adjustment with a visible usable minimum. |
| Action size | Independent adjustment; update position limits for the complete hit target. |
| Action opacity | Independent adjustment without disabling the hit target. |
| Action position | Drag only in the editor; constrain the full control to its assigned half and SafeArea. |
| Swap control sides | Swap regions and corresponding inspectors; retain world directions. |
| Tap to hold controls | Retain the preference and explain the selected toggle behavior. |

Because the joystick floats during play, its preview shows a representative origin
or a controlled drag demonstration. Moving it in the preview does not save a
fixed joystick placement. Action dragging repositions the circular button without
triggering Jump/Interact or moving the traveller.

Size/opacity limits, initial values and icon selection are not supplied by the
owner. Choose them through layout and phone testing. Preserve a readable opacity
floor and an adequate touch target even at the smallest setting; do not offer an
invisible control as an ordinary setting.

### Handedness and position constraints

**Swap control sides** exchanges the physical regions for left-handed play.
In default mode the complete action target stays in the right half; in mirrored
mode it stays in the left half. The joystick takes the opposite half. This is the
necessary interpretation of the owner's default right-half constraint together
with the requested left-handed option.

Do not invert world axes. Left still moves left on a right-hand joystick; up
still climbs up. Swap the editor tools with their control rather than leaving
movement settings beside the action button.

Persist action placement as bounded normalized coordinates within its assigned
half, rather than physical pixels. Compute the usable centre rectangle after
subtracting control radius/hit-target bounds and HUD/system insets. Map the saved
coordinates into that rectangle for the current screen. Increasing size, changing
orientation or adding a notch must not put part of the target beyond the screen
or midpoint. Mirror the physical placement consistently and clear active input.

If a selected layout cannot fit on a smaller supported screen, clamp its effective
rendered size/position, show the effective preview and keep the saved preference
until the user explicitly saves an edit. A viewport resize alone must not rewrite
their preferred placement. Test repeated mirroring and both landscape orientations
for drift.

### Save Undo and Back

The proposed transaction is deliberately precise:

1. Entry snapshots the latest successfully saved control configuration and
   creates a local editable draft. Loading errors use the existing recovery path.
2. Slider, drag and handedness edits update only that draft and the static preview.
   They do not call the current immediate-save update path.
3. **Save** validates the draft, commits the control fields through the existing
   serialized preference owner, and awaits successful persistence. Show Saving,
   prevent duplicate commits and then update the saved baseline. Save stays on
   the page so the player can confirm the result.
4. **Undo** restores the latest saved baseline. This proposal treats Undo as
   discarding unsaved edits, not a new multi-step editing history. Disable it when
   the draft matches that baseline, and make the meaning clear in helper text.
5. **Back** returns immediately when clean. With unsaved edits, offer Save and
   return, Discard and return, or Keep editing in the same paper surface. System
   Back/Escape follows the same rule.
6. On write failure keep the draft and its preview, report the failure and allow
   retry. Do not show Saved or automatically leave. Preserve the last successful
   on-disk configuration; show any active unsaved session state truthfully.

Keep the page mounted while backgrounded when possible, without writing the
draft. A cold process restart loads the last successfully saved preferences;
unfinished drafts are not silently persisted. Settings entered from a level
returns to that same paused run and requires Continue. Preview touches cannot
leak into that run or leave a held pointer armed.

The inspected baseline preference schema was strict version 2 with a bounded codec,
legacy migration and corrupt/future-file preservation. Add a new explicit version
for independent sizes/opacities and action position, with old-version fixtures.
Retain mirrored layout, Tap to hold and unrelated audio/motion/haptic values.
Define how old size/inset/lift map to the new defaults. Do not write raw sensor
samples, edit campaign storage, overwrite unknown future files or reset settings
merely because the product name changed. Review whether the existing payload
bound remains sufficient instead of enlarging it automatically.

## 8 Consistent menus

Use the already shared paper UI across campus comic and Chapter 5 scenes. This
does not require repainting Chapters 1–4 in watercolor. Reuse colors, typography,
frame spacing and action roles from `LevelMenuPanel`, extending the common theme
where a full-screen page needs the same appearance.

| Menu family | Work and preservation boundary |
| --- | --- |
| Home and grouped submenus | Single-screen Home, clear category labels, consistent return routes. |
| Journey, stage details and story replay | Readable stage/unlock state and retained story access; preserve progress. |
| Pause, restart, checkpoint, leave and completion | Same paper action hierarchy and panel replacement; preserve confirmation, persistence and Continue rules. |
| Settings categories and Controls | Consistent full-screen framing, visible navigation and explicit Controls transaction. |
| Guides and sensor help | Clear reading layout, scroll gutter and return to Pause; no capture restart from styling. |
| Workshop, QR/PIN and snapshot details | Keyboard-aware layout, camera-denial PIN fallback, clear loading/error/retry actions. |
| Published stages, public details and results | Readable identity/delivery states and existing validation/retry behavior. |
| Retained debug tools | Reachable through their grouped debug entry; avoid unrelated diagnostic redesign. |

Full-screen menus have a visible title and an obvious Back action. Keep their
navigation/actions outside a long scrolling body when practical. A busy state
does not allow double taps to launch duplicate actions. Destructive choices remain
clearly distinguished and confirmed; Back cannot act as a hidden reset.

Decorative foreground never covers menu text, sliders or touch targets. Check
contrast over snow, dark caves and painted night scenes. Large text and the
on-screen keyboard may require reflow/scrolling in secondary pages, with no
clipped primary action. Do not stack multiple modal frames or silently resume a
paused level after returning from a menu.

## 9 Implementation sequence and review choices

Continue implementation in checked milestones on the current
`feat/117-wanderfold-mobile-ui` branch, created from verified latest main under
`CONTRIBUTING.md`. Issue #117 covers the complete redesign, including application
changes, assets, migrations, tests and device acceptance. This guide is the first
deliverable on that branch; it does not establish application delivery.

1. Record current routes, screen captures, old preference fixtures and campaign/
   story/continuation samples. Resolve concurrent #114 changes and any tutorial
   wording conflict.
2. Select Home composition, traveller pose, icon master and 5-3 interaction glyph.
   Confirm the proposed parallax interpretation, joystick follow policy, sector
   boundary/toggle behavior and Undo transaction. No production asset has been
   selected by this guide.
3. Implement pointer ownership, horizontal mapping and Alpine sector translation
   against the existing input boundary. Verify lifecycle release before replacing
   visible buttons in every runtime.
4. Add preference migration and the dedicated Controls page, using the static
   shared preview and explicit save transaction.
5. Integrate Home grouping/motion and Wanderfold metadata/icons, with a checked
   Mobile export pipeline and unchanged installation identity.
6. Finish the menu audit and run the full relevant checks and real-phone review.
   Record rollback points and actual evidence before normal review/delivery.

Keep proposals visible in review: precise size/opacity defaults and bounds,
joystick dead zone/follow/hysteresis, Home motion strength, glyph artwork and
final category labels all need selection and device evidence. These are routine
implementation decisions within the issue; no selection or test result is implied
by writing the plan.

## 10 Verification and evidence

### Focused automated coverage

Test behavior rather than screenshots alone:

- Horizontal semicircles, neutral centre, exact vertical/diagonal boundaries,
  overshoot and edge-origin neutrality.
- All Alpine sectors and transitions, climb sign, wall eligibility and no
  simultaneous horizontal/climb output; supported custom-map climbing.
- Two-finger ownership, extra fingers, midpoint crossing, cancel/release,
  lifecycle clearing and fresh input after menus/transitions.
- Short/held Jump, toggle mode, semantic actions and scenic Interact eligibility
  without jump or unrequested repeat.
- Handedness, normalized placement, complete-target bounds, size/opacity limits
  and both landscape orientations.
- Draft isolation, Save/Undo/Back, write serialization/failure, corrupt/future
  preferences, old-version migration and cold restart.
- Static preview isolation from simulation, sensors, audio and progress.
- Home visibility/motion ownership, static fallback, reduced motion, grouped
  routes, link deferral and no primary-menu overflow.
- Pause/recovery/leave/completion semantics, old campaign/story saves and
  workshop/public access/result delivery.

### Future validation commands

Resolve dependencies using the documented setup and pinned Flutter SDK first.
From the repository root, the wrapper enters `apps/mobile` automatically:

```bash
bash scripts/flutter-tool.sh analyze --no-pub
bash scripts/flutter-tool.sh test --no-pub test/preferences test/gameplay test/campaign
bash scripts/flutter-tool.sh test --no-pub
bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart
bash scripts/flutter-tool.sh build apk --debug --no-pub --target lib/main.dart
git diff --check
```

The focused directories exist in the inspected baseline; new tests may also
belong beside the new Home/control modules. Run that focused coverage during
development and the full Mobile suite before completion.

For icon/export changes, run the updated generator consistency check:

```bash
bash scripts/node-tool.sh npm run check:art
```

If shared Dart runtime, contracts, shared artwork or resource generators change,
run the applicable full cross-application checks:

```bash
bash scripts/node-tool.sh npm run check
bash scripts/build-desktop-playtest.sh --test
```

Apply affected asset checks as well, such as the existing Glowworm/Alpine/
scenic/campus export checks where their source or exports change. Do not run a
generator that overwrites unrelated assets just to obtain a passing check.
Toolchain/dependency/project-structure changes also require the clean-clone or
snapshot validation documented in Foundation Maintenance Notes.

These were the planned commands. Section 14 records the commands actually run
during implementation and keeps automated/native evidence separate from devices.

### Physical device and visual acceptance

Record device, OS, Git/build identity, platform, screen size, text scale and saved
layout. Use both landscape orientations and representative small/large phones.
Proposed layout test sizes include 568×320, 667×375, 844×390 and 926×428 logical
pixels, with notches/insets and text scales 1.0, 1.5 and 2.0. Confirm the supported
matrix during implementation; those values are coverage proposals.

On actual phones verify Home's four-direction depth response, stable buttons,
static/reduced-motion fallback and lifecycle shutdown. Check ordinary horizontal
movement, simultaneous action, variable jump, Alpine ascent/descent/mantling,
scenic interaction/transport and repeated release/rearm. Repeat in mirrored mode
and at the chosen size/opacity/position extremes.

Exercise Save, Undo, clean/dirty Back, failure/retry and cold restart. Inspect the
static preview for absent mechanisms/movement. Traverse every retained menu and
the QR/PIN keyboard route. Upgrade over an existing install and verify the new
name/icon together with preserved progress, stories, continuations and links.

Capture before/after screens and short motion/touch recordings. Measure basic
Profile-mode frame behavior for Home and representative gameplay with controls;
record actual measurements and limits instead of claiming performance from
static captures. Keep automated, simulator, build/install, physical-play and
owner visual-acceptance evidence separate. Unsupported/unavailable platforms or
unrun scenarios remain explicitly unverified.

### Planning pass verification

Issue #117 was read back after creation to verify its title, complete body, open
state, owner and Mobile label. The requested worktree matched fetched main before
the issue branch was created. Documentation whitespace, English-only
content and relative source links are checked before delivery. No Flutter test,
application build, sensor capture or gameplay acceptance is claimed here.

## 11 Scope exclusions

The initial planning pass preserved application source. The owner subsequently
authorized full implementation and coherent local commits. Push, PR creation
and merge remain prohibited. This implementation excludes a Web/API rebrand,
bundle-ID or link-scheme change, save reset, map/hash rewrite for branding, new
physics or stage mechanics, broad architecture/streaming work, #114's resource
cleanup and app-store publication.

## 12 References

- [Contribution guidelines](../CONTRIBUTING.md) and [issue-tracker conventions](agents/issue-tracker.md).
- [Domain-documentation guidance](agents/domain.md) and [ADRs](adr/).
- [First Release MVP](FIRST_RELEASE_MVP.md), [historical implementation guide](FIRST_RELEASE_IMPLEMENTATION_GUIDE.md) and [Foundation maintenance](FOUNDATION_MAINTENANCE_NOTES.md).
- [Mobile README](../apps/mobile/README.md), [preferences and recovery](SWAYBOUND_PREFERENCES.md) and [campaign guide](SWAYBOUND_CAMPAIGN.md).
- [Chapter 5-1 design guide](SWAYBOUND_CHAPTER_5_LEVEL_1_GUIDE.md), [5-2 guide](SWAYBOUND_CHAPTER_5_LEVEL_2_GUIDE.md) and [5-3 scenic implementation](SWAYBOUND_CHAPTER_5_LEVEL_3_IMPLEMENTATION.md).
- [Native sensor bridge](../packages/swaybound_sensors/README.md).
- [Flutter pointer and gesture documentation](https://docs.flutter.dev/ui/interactivity/gestures), which describes pointer down/move/up/cancel and gesture recognition.
- [Flutter accessibility documentation](https://docs.flutter.dev/ui/accessibility), for framework support and accessible UI review.

The external Flutter pages inform the input/accessibility approach. Joystick
geometry, navigation grouping and save transaction are product design proposals
in this guide, not rules prescribed by those pages.

## 13 Home concept candidate

**HOME-C01 v1** is the first scene candidate for user selection. It places the
existing 5-1 traveller and painted pasture on the left, with quiet upper-right
space for the **Wanderfold** title and right-middle space for the primary menu.
The image contains no baked-in text or controls.

- [Concept image](../art/wanderfold-mobile-ui/concepts/2026-10-03/images/home-scene-v1.png).
- [Composition and provenance](../art/wanderfold-mobile-ui/concepts/2026-10-03/README.md).
- [Exact generation prompt](../art/wanderfold-mobile-ui/concepts/2026-10-03/prompts/home-scene-v1.txt).

Status: HOME-C01 v1 selected by the owner on 3 October 2026. The approximately
16:9 concept remains unchanged as the selection record. Its traveller-free
production plate is connected to Home, with the existing `hero-0` rendered as a
separate depth layer. The concept used C01-A, K01 v3 and the existing hero atlas
as references. Selection approved the scene direction; production icon/UI and
physical-device comfort still require owner review.

## 14 Implementation record and review handoff

### Selected implementation

- Home renders the selected painted landscape and separate existing 5-1 traveller.
  The outlined native **Wanderfold** title replaces its **o** with a bright-core,
  dark-rimmed cyan guiding-light orb. Accessible text remains the full name.
  Botanical watercolor frames contain native labels/icons and rectangular targets.
- Four root entries: Play Official Levels, Workshop, Settings, More. Workshop
  retains published stages and QR/PIN/accepted-link playtests;
  More retains help and debug-only tools. Invalid links use a bounded notice and
  shared paper dialog. Its 44-pixel notice area and single-line label cannot shrink
  primary touch targets at large text. A queued link opens only on return to root Home.
- Home uses only the existing accelerometer bridge when already available without
  requesting access. Gravity is transformed to screen orientation, recentered,
  normalized against 0.32 g, bounded to ±1 and filtered by 0.16 interpolation.
  Background travel is ±5 logical pixels, traveller ±13; background overscan is
  3.5%. The menu plane stays fixed. Epoch, age/quality, stop/start and route barriers
  prevent stale samples or overlapping gameplay capture. Readings older than
  500 ms or more than 50 ms ahead are ignored; a 250-ms watchdog restores neutral
  after 500-ms silence. Saved/system reduced motion and unsupported/denied hardware
  retain a complete static Home. This is depth parallax, without a refraction shader.
- Joystick origin is the eligible touch-down point, with its visible circle clamped
  inside the assigned half. The base stays anchored for that gesture; the knob
  follows bounded displacement up to 48% of base radius. The dead zone is 12% of
  base radius. Cross-midpoint movement retains its pointer role and bounded knob;
  it never presses the action button. Release returns the discoverable resting
  stick. Optional base-follow/hysteresis were not selected; phone tuning is pending.
- Ordinary stages use horizontal semicircles; exact vertical displacement is
  neutral. Official 5-2 and supported custom climb-wall maps use four cardinal
  sectors, diagonal ties horizontal, one intent at a time. Authored climb/mantle
  rules and keyboard controls remain authoritative. Separate Alpine climb buttons
  are removed. Jump remains press/hold/release; 5-3's sparkle is momentary Interact.
- Tap to hold latches a directional drag on release; repeating it or tapping neutral
  stops, another direction replaces it. The resting knob indicates the held
  direction. Semantic directional/Stop actions remain available during gameplay;
  Jump toggles, Interact does not. Lifecycle, layout and ownership barriers clear
  active input. HUD/hints/paper panels have pointer priority above movement capture.
- Controls is a second-level full-screen Settings page. It renders only the first
  5-1 pasture background/terrain/hero, without simulation, mechanisms, capture,
  ticks, audio or progression. The preview renderer is excluded from gameplay
  semantics; editor action-position nudge/drag semantics remain. Short preview
  heights below 240 logical pixels or larger text use Joystick/Action inspector
  dialogs with the shared paper panel; taller previews use scrollable side cards.
  The Save/Undo/Back footer stays outside inspector scrolling.
- New defaults: joystick 96, action 76 logical pixels; size bounds 56–144 and
  56–128 respectively; opacities 55%/65%, bounded 25–100%; action position
  x=0.8/y=0.86 in its half. The complete circle clamps to usable bounds; effective
  viewport clamping does not rewrite preferences. Mirroring swaps physical halves
  and inspectors, preserving world axes. HUD capture is reserved above controls.
- Preferences v3 keeps the original save root and strict 2,048-byte bound. It
  preserves v1/v2 files, mirroring/Tap to hold and unrelated settings. Old size
  presets map to both diameters, inset/lift to approximate normalized placement.
  Save merges only control fields onto latest settings and awaits its serialized
  snapshot write before activation. Failure keeps the editor draft and prior
  controls; Undo restores the last successful save; dirty Back offers Save/Discard/
  Keep editing. No unfinished draft is written implicitly.
- iOS/Android labels and MaterialApp metadata are Wanderfold. Existing application
  IDs, accepted swaybound URLs, campaign/story save roots, map bytes/hashes and
  physics remain unchanged. The Mobile-only export script owns 22 outputs from
  three hashed PNG masters; the previous generator owns Web/legacy references.
  Pillow 12.2.0 is used only for regeneration; consistency checks need standard
  Python 3. No application dependency, lockfile or CI workflow changed.

### Menu audit

| Family | Delivered change and retained behavior |
| --- | --- |
| Root Home | Watercolor botanical entries, responsive title/menu, no scroll or paging. |
| Workshop/More | Titled grouped secondary pages, persistent AppBar Back, native scroll for long content. |
| Journey, stage details, story replay | Shared paper theme/card/button roles; stage order, unlocks, story replay and saves preserved. |
| Pause/recovery/leave/completion, guides, sensor help | Existing `LevelMenuPanel` owns replacement, scrolling and fixed footer; shared theme reinforces colors/roles. Continue, save/retry and destructive confirmation remain intact. |
| Settings/Controls | Matching paper theme; separate transactional full-screen editor and readable compact inspectors. |
| QR/PIN/playtest, public browsing/detail/results | Shared page/theme/button styling; existing keyboard-aware forms, validation, result delivery and fallback routes retained. |
| Debug tools | Grouped under More, still debug-only; original diagnostic room input is preserved. |

Only the necessary touch-help wording changed where it taught retired arrows.
Chapter/tutorial images, cue positions/triggers/feedback, maps and sensor puzzles
were not redrawn or changed. The shared full-screen theme uses ink/paper/moss,
44-pixel minimum button targets and restrained outlined cards/actions.

### Actual verification

Toolchains: Flutter **3.47.2**, Dart **3.13.2**, Node **24.20.0**, npm **11.19.0**.
Commands below were run from the repository root using these explicit local SDKs;
the wrapper changes into Mobile. Replace local SDK paths on another machine.

```sh
export SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter
export SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin
bash scripts/flutter-tool.sh pub get
bash scripts/node-tool.sh npm ci
bash scripts/flutter-tool.sh analyze --no-pub
bash scripts/flutter-tool.sh test --no-pub
bash scripts/flutter-tool.sh test --no-pub --concurrency=2
bash scripts/node-tool.sh npm run check
bash scripts/build-desktop-playtest.sh --test
python3 scripts/generate-wanderfold-mobile-art.py --check
bash scripts/flutter-tool.sh build apk --debug --no-pub --target lib/main.dart
bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart
bash scripts/flutter-tool.sh build ios --simulator --debug --no-pub --target lib/main.dart
git diff --check
```

- Dependency resolution passed with lockfiles unchanged; npm ci reported zero
  vulnerabilities. Existing optional fsevents script policy was preserved.
- Static analysis passed with **No issues found**. The main Mobile suite passed
  **1031 tests**, with **3 existing conditional skips** (one opt-in private
  save diagnostic, one capture export and one Web-only native-runner case). Focused editor/gesture/
  navigation/Chapter 5/motion/migration tests also passed. The final preview
  accessibility correction passed all four Controls tests.
- Full Node checks passed: resource consistency, Contracts/Web/API lint/typecheck/
  tests/build. Desktop checks passed **38 runtime checks**, plus the compiled
  Glowworm/Alpine/round-door checks. These are local results, not GitHub Actions.
- The Mobile export check verified 22 outputs and three masters. Web assets and
  both application lockfiles have no diff against the baseline.
- Android Debug APK and signed iOS Profile build passed. Android `aapt dump badging`
  confirmed Wanderfold and the unchanged application ID/icon density targets.
  Final Android/iOS native rebuilds include the preview semantics, compact-notice
  spacing and display-only help refinement. Simulator Debug build, install and launch passed on **iPhone 17 Pro, iOS 26.5**.
  Native Home and Controls were inspected; swapping sides, Save, process restart
  and restored mirrored layout were verified, then default sides were restored.
  The installed simulator smoke build is the Home checkpoint `bfa311e`; the small
  final preview-semantics correction is separately tested.
- Early simultaneous native builds ran out of disk space. Only this task's
  generated Mobile build directory was removed before successful serial rebuilds.
  No user save, source, unrelated checkout or signing identity was deleted/changed.
- A Git-only source snapshot was exported from `bfa311e`, then updated with the
  committed preview correction. It resolved dependencies and passed analysis.
  The first full snapshot run while Xcode was compiling had **1029 passes, 3 skips
  and one 30-second image-capture timeout** in the unchanged cameo-render test.
  The final rerun used `test --no-pub --concurrency=2` after heavy native compilation
  stopped. Its final result is recorded below.

The final tracked-source rerun passed **1030 tests, 3 conditional skips**, with
**No issues found** from analysis. The unchanged cameo capture passed; no test
timeout or assertion was weakened. After that complete suite, the last compact
Home notice-spacing refinement and editor captures passed nine focused tests.
A subsequent default-concurrency final-source run exposed the wide-font notice
height (fixed with a bounded 44-pixel area/single-line label), an unchanged
sensor-freshness assertion and a round-door capture timeout. The repaired Home
and unchanged native-motion tests passed all ten focused tests without changing
sensor rules. Final full verification uses two workers; its result follows.

The final complete Mobile suite passed **1031 tests, 3 conditional skips** using
`test --no-pub --concurrency=2`, with **No issues found** from final analysis.
The unchanged sensor assertion and render capture passed; their exact
default-concurrency timing failure causes were not proven. Neither assertion
nor test timeout was weakened. The final Home capture run passed all five cases.

The device-settings help now names Wanderfold; protocol URLs remain unchanged.
The snapshot contains only tracked sources,
assets and documented pub dependencies, without the worktree build caches.

[Widget and native screenshots](../art/wanderfold-mobile-ui/verification/README.md)
are separate from physical-phone evidence. Widget captures cover 568×320 (including a large-text invalid-link notice) and
844×390 with SafeArea insets and text scales 1.0/2.0, four contained 44-pixel Home
entries and visible Controls footer/inspectors. The native simulator screenshots
show actual startup and preview; simulated motion does not prove the phone lens
response. No Android emulator was installed (no configured AVD was available).

### Remaining acceptance

Implementation and automated/build verification are delivered. Owner review of
production artwork/icon, physical Android/iPhone four-direction motion, both
orientations, multitouch comfort, extreme layouts, launcher masks, upgrade over
real saves and Profile frame pacing remain unverified. Issue #117 stays open for
those gates and normal independent review/delivery. No push, PR or merge occurred.

### Local rollback checkpoints

| Commit | Scope |
| --- | --- |
| `1a0663b` | Selected concept, English specification and title/botanical requirements. |
| `befef5c` | Floating input, gameplay integration, preferences v3 and transactional Controls editor. |
| `bfa311e` | Painted Home, navigation/motion, wordmark, display name/icon and export pipeline. |
| `2f2cbf9` | Preview accessibility correction and regression coverage. |
| Final review checkpoint | Compact notice spacing, verification, operational docs and native captures; see `git log --oneline`. |

To inspect any earlier state while keeping this branch intact, create a detached
review worktree at its commit (for example `git worktree add --detach /tmp/wanderfold-review befef5c`).
To undo a particular delivered milestone while retaining later work, use
`git revert <commit>` and resolve any dependent-file conflicts deliberately;
reverting a schema/shared-test helper may require adapting its later consumers.
Do not use a hard reset or restore the whole checkout over unrelated work.
Keep pending edits committed or stashed before reverting. This handoff performs
no rollback for you. Preserved v1/v2 preference files help inspect an older app,
but they represent its earlier settings; do not delete v3 or campaign/story saves.

Open the current implementation in VS Code from Terminal:

```sh
code "/Users/rione1/.codex/worktrees/7202/project-implementation-journalocracy"
```

## Owner iPhone feedback pass — 4 October 2026

Implement the owner's nine-point device review on the existing local branch.
This amendment supersedes the former ordinary Jump dot and always-visible stick.

- Fade the idle/released joystick at its last position; summon it immediately at a fresh eligible touch. Show an upward arrow for Jump and keep scenic Interact distinct.
- Give Chapter 5 mechanisms material-matched activation/locked cues, with a short clasp animation after a bridge becomes usable. Replace slide arrows with a scene-matched `Slide!` sign; do not add Chapter 1–4 guide lines.
- Audit every Chapter 5 region's ambience and checkpoint music. Preserve already distinct tracks and the scenic accordion/guitar duet. Waipoua uses birds; cave water becomes quieter with audible droplets. Keep microphone isolation and pause/disposal barriers.
- Use distinct haptic strengths and pulse rhythms for accepted jumps, landings, checkpoints, mechanism successes and meaningful contextual actions. Death receives the strongest pattern. Respect the saved Haptics switch and cancel pending pulses on interruption.
- Show short, fully readable HUD stage/scene names with scene-appropriate contrasting text. Keep full identities in Journey and Stage guide.
- Keep gameplay/NPC hint text concise. Put detailed traversal instructions in Take a breath → Stage guide without changing saved map/stage identity.
- Centre readable death text with a longer presentation dwell in Chapters 1–4 and hazardous Chapter 5 stages; scenic 5-3 stays death-free.
- Expand and simplify the dedicated Controls editor, retaining the static pasture, transaction and bounded dragging. Keep Back inside an outlined button and use a compact instruction near adjustment controls.
- Capitalize the Home action as **Play Official Levels**.

The implementation and automated verification are delivered in the
[feedback evidence record](./evidence/2026-10-04-wanderfold-playtest-feedback/README.md).
The final full Mobile run passed **1038 tests, 3 conditional skips**, and analysis
reported **No issues found**. Full Node and compiled desktop checks passed.
Original audio exports, route/hash checks, capture lifecycle and audible-input
guards passed. Subjective music, real speaker isolation and haptic comfort remain
owner device acceptance. Native delivery and rollback commits are recorded in
the same evidence record. No push, PR creation or merge is authorized.


The final sign typography follow-up passed 14 focused painter/feedback cases;
the distinct checkpoint-score correction passed the audio consistency check and
10 feedback/capture tests. Final Android Debug and signed iOS Profile builds
passed, including packaged audio hash verification. The iOS Profile app was
installed in place on the owner's iPhone 16 Pro (iOS 26.6.1). After the owner
unlocked the phone, CoreDevice successfully launched Wanderfold. Installation
and launch do not imply physical gameplay acceptance. No app data was cleared.

The owner-feedback checkpoints are `210dc25` (input/editor), `07ed778` (chapter
feedback and audio integration), and the final score/delivery commit in local
history. The last checkpoint isolates the explicit regional arrival scores and
can be reverted without removing the other UI and gameplay feedback.

## 16 Second owner scene-feedback pass — 4 October 2026

These requirements supersede conflicting first-pass presentation/audio details. The local implementation and automated verification are complete; renewed physical-device acceptance remains pending. No push, PR creation or merge is authorized.

1. Make 5-2 sound audible in its actual microphone-enabled regions: rain in the foothills, wind across snowy ridges, a warm camp melody and a broad majestic summit score. Preserve the existing capture session, calibration and output guards.
2. Keep 5-3 progress saving silent and preserve existing save compatibility. Remove checkpoint presentation/feedback from scenic play. A successful Interact press gives one short cue and one vibration; proximity, autosave, repeated rejected input and scene transitions do not.
3. Use traffic/crowd ambience without sea in Auckland; piano without sea in Sky Tower; granular sand with a very quiet coast in Te Paki; relaxing music without sea in Rotorua. Reduce the water layer in Napier and Lake Tekapo while preserving their musical phrases and the accordion/guitar duet.
4. Reduce 5-1 cave water again; remove both dots from Slide! signs. The hint icon must follow the immediate action (slide, tilt, compass, rotation, climbing, microphone or conversation), not the chapter's microphone capability.
5. HUD titles, Attempt and death notices use flat text without strokes/shadows. Keep white on readable backgrounds and switch to dark ink on bright backgrounds. The explicitly outlined Home wordmark is unchanged.
6. Remove Jump sound in 5-4 and official Chapter 1–4 tutorials.
7. Replace Chapter 5 wireframe activation/lock indicators with scene-matched physical signs and latch structures. Read actual arming state for cross/check readiness; animate the bolt when a bridge/light bridge fully materializes and retain the locked frame. Apply matching physical cues to the watermill, counterweights and echo stones. Mechanism locking is silent.
8. Play an original melodic answer only after a 5-4 echo stone successfully activates. Preload the recording-compatible player, suppress its acoustic pulse/tail without restarting capture, and stop on pause/death.
9. Lantern Feast reuses the exact 5-3 orchard soundtrack.
10. Reduce early 5-4 loading/rendering overhead and repeated painting queries. Record repeatable CPU/decode measurements separately from physical-phone frame pacing.
11. After integration, remove only assets proven unused through runtime, manifest, generator, Web, test and provenance checks. Record deletions and retain recoverability in local Git history.

Physical-device listening, microphone coexistence, artwork readability and frame pacing require renewed owner acceptance.

### Implementation evidence and recovery

See [the second-pass evidence](evidence/2026-10-04-wanderfold-scene-feedback/README.md)
for the exact commands, production screenshots, resource measurements and device
handoff. Mobile passed 1042 tests with four conditional skips; analysis is clean.
The subsequent native-microphone Slide icon capture passed eight cases, and the
last flat-HUD/campaign/scenic checks passed thirteen cases. Root Node and all 38
desktop checks also passed. These results do not establish acoustic or frame-rate
acceptance on the owner's phone.

- `079010a`: regional audio, successful-interaction feedback, silent scenic saves,
  tutorial/5-4 jump sound removal and flat scene text.
- `53b9bb8`: scene signs/locks, contextual hint icons, separate Waipoua status
  contrast, smaller per-region decoding and render-query reductions.
- The following `chore(assets)` checkpoint removes only the 14 retired WAV exports
  and records the final handoff. Restoring that cleanup commit's parent recovers
  the retired exports without discarding the revised gameplay/artwork.

Keep these local commits; do not squash away recovery points before review.
For a whole-pass rollback, revert newest to oldest so shared helpers remain
consistent. For a specific visual/audio defect, inspect the affected commit and
restore only the relevant source/asset pair, then rerun its focused check. Avoid
`git reset --hard`: a reversible correction commit preserves unrelated good work.
The original redesign and previous feedback checkpoints remain in history.


Both Android Debug and signed iOS Profile builds passed. Both packages contain
all 60 current WAVs with exact source bytes and none of the 14 retired WAVs. The
Profile app was installed in place and successfully launched on the owner's
iPhone 16 Pro, iOS 26.6.1 (23G83), without uninstalling or editing saves. The
application identity remains `nz.ac.auckland.cs734.swaybound`, Wanderfold 1.0.0 (1).
No push, PR creation or merge occurred. Device listening, acoustic coexistence,
visual acceptance and frame pacing are the remaining owner review boundary.

## 17. Third owner device-feedback pass — painted assets and scene handovers

This pass supersedes the procedural sign/latch presentation in section 16 and
its Auckland, Te Paki and weather mixes. The owner subsequently clarified that
**Milford Sound is correct and must remain unchanged**, and requested an audit
of automatic scene handovers throughout **all four Chapter 5 levels**.

1. Use actual generated **gouache raster artwork** for scene-matched activation
   signs, lock structures, Slide! signs and the 5-2 safety rope. The owner rejected
   the first generated set for style inconsistency. Repaint all three sheets
   against the existing Alpine and volcanic props: broad opaque brush marks,
   restrained matte materials and no ornamental crystal/gloss treatment.
   Runtime consumes only the v2 masters described in `art/chapter-cues/README.md`.
2. Preserve actual readiness, deployment and collision rules. Painted crosses
   become checks when the station is genuinely armed, or stays complete. Hinge
   housings and pins express lock state without activation wireframes; the pin
   settles after the usable deck appears and keeps its final frame. Mechanism
   locks remain silent. No physics, stage JSON or content hash changes.
3. Automatic scene/resource/story handovers inside 5-1, 5-2, 5-3 and 5-4 must not
   show **Take a breath**. Freeze stepping with the existing busy/story gates,
   release capture/audio as required and resume the new region automatically.
   Explicit pause, backgrounding, recovery, load failure and final completion
   retain their existing user-visible pause behavior. An explicit pause always
   invalidates pending asynchronous resumption; returning to foreground alone
   never resumes gameplay. Include the Sky Tower story-to-orchard handover.
4. Snowy weather uses quieter irregular **whooshing air**, without the former
   slow low-frequency surf-like wash. Rain is gentler and less dense, with
   separated small drops; this is an occurrence-density change, not a pitch
   requirement. Preserve warm camp and expansive summit music. Record source
   peak/RMS changes separately from device listening.
5. Remove the sunrise halo's transparent-black gradient endpoint; fade the warm
   sun color to the same RGB with zero alpha. Preserve the existing sunrise
   timing, horizon clipping and scene painting.
6. Auckland uses low-volume, separated real crowd cheers, with **no sea or
   traffic layer**. The CC0 recording's source, permission and transformations
   are recorded in `art/audio/chapter5/sources/README.md`. Remove walking effects
   throughout 5-3. Te Paki has only the existing sea-noise character: remove
   granular sand, sandboarding sound and the music pad. Keep the separate
   surfing, rowing, fireworks and accepted-Interact effects.
7. Sky Tower title and Attempt are white, flat text. Keep **Milford Sound** and
   the Home wordmark unchanged.
8. After route/generator/test integration, delete only proven-unused runtime
   sounds and retain their exact names/hashes/recovery commit in a cleanup
   inventory. Keep required generation inputs, the CC0 source, musical duet,
   echo response, save compatibility and unrelated production art.

The implementation evidence and exact commands are recorded in
`docs/evidence/2026-10-04-wanderfold-painted-assets-feedback/README.md`.
Owner listening, final artwork acceptance and physical performance remain
separate from automated checks and successful installation. Continue with
coherent local commits only; **no push, PR creation or merge** is authorized.

The completed pass passed static analysis, **1,048 Mobile tests with four
conditional skips**, the complete two-worker Node checks (375 Web, 11 API,
63 Contracts), 38 desktop runtime checks and compiled Chapter 5 bridge checks.
All three scene-rendering suites passed. The renderer's bounded test allowance
and initial timing failures are documented in the evidence rather than hidden.

Final Android Debug and signed iOS Profile builds passed. Both packages contain
the exact **58 current WAVs and three v2 cue masters**, and exclude all 17 retired
WAVs across the two cleanup passes. The Profile app was installed in place and
launched on the owner's iPhone 16 Pro, iOS 26.6.1 (23G83), with the original
bundle identity and saves retained. No push, PR or merge occurred.

Local checkpoints are `4da2e3b` (gouache art/integration and hazardous-scene
handover fixes), `fff73d9` (weather/scenic audio and story handoff), and the
following `chore(assets): retire unused scenic sounds and record delivery`
checkpoint (three unused WAVs, recovery inventory and verification records).
For a complete rollback, revert newest-to-oldest; for a single visual or audio
issue, use a focused correction to retain unrelated accepted work.

## 18. Fourth owner device-feedback pass — scene music and interaction clarity

This pass supersedes the corresponding weather, cave-water, generic Interact
and text-color requirements above. The owner's six requests are:

1. Sheep Trail's title and centered death notice use flat white text. Remove
   its four spike entities only; retain spike artwork and all cave hazards.
   Keep existing 5-1 checkpoints through the exact, fully validated revision
   migration in ADR 0002. Retain the six rests, terrain, surviving entity IDs,
   mechanism state and unrelated campaign progress.
2. Every 5-1 cave, including the optional meeting cave, uses peaceful music and
   sparse droplets without continuous flowing water. The entrance/meeting loop
   adds soft harmony and a spacious melody; depths and ferry retain their calm
   phrases with their water bed removed. Music controls these backgrounds;
   Sound effects independently controls action and checkpoint responses.
3. Restore scene-specific 5-3 interaction melodies on accepted Interact input.
   Give all twelve actual action points distinct responses, including boarding
   versus landing/putting down the board and Tekapo's two interactions. Keep
   autosaves silent and emit one cue/haptic per accepted interaction. Preserve
   the Napier accordion/guitar performance and existing surfing, rowing and
   fireworks effects. Do not add interactions to automatic scenic moments.
4. Hide title, Attempt, upper action buttons, hint bar and save warning during
   all three page-turn cover phases. Keep only the existing bottom progress
   phrase, slightly bolder at weight 600. Restore ordinary HUD/controls after
   reveal; explicit pause, background and failure recovery still work.
5. All six 5-2 scene titles and death notices use flat white text. Shared
   Attempt text follows white too; no outline/shadow treatment is added.
6. Rainy/snowy 5-2 regions use adventurous, tense melodies without rain or wind
   sounds. Preserve the warm camp and expansive summit music. Retain legacy
   filenames for route compatibility; their contents are newly authored music.

Remove only the superseded generic Interact WAV after checking runtime,
source generators and tests. Preserve its hash/recovery revision in
`art/audio/chapter5/retired-fourth-pass.json`; keep all spike art. Verification
and delivery are recorded in
`docs/evidence/2026-10-04-wanderfold-scene-audio-refinement/README.md`.
Use coherent local rollback commits. No push, pull request or merge is allowed.
Auditory quality and speaker/microphone coexistence need owner device review.

The fourth pass completed with clean static analysis, **1,054 Mobile tests passed
and four conditional skips**, full Node checks (375 Web / 11 API / 63 Contracts),
38 desktop runtime checks and compiled Chapter 5 bridge checks. The prior
outdoor-spike assertion and final rerun are documented in the evidence.

Signed iOS Profile and Android Debug builds passed. Both packages were audited
against 69 current WAVs, existing cue art and revised map documents; all 18
retired WAVs are absent. The Profile app was installed in place and launched
on the iPhone 16 Pro running iOS 26.6.1 (23G83). Physical audio acceptance remains
with the owner. Local checkpoints: `936f7a9` (UI/maps/save compatibility),
`ee6b993` (music and interaction responses), followed by the documentation and
native-delivery evidence commit. No push, PR or merge occurred.


## 19. Fifth owner device-feedback pass — background loudness

1. Keep background music at a comparable perceived level between scenes.
   Measure all existing scene backgrounds, including First Snow versus
   Foothills, and apply asset-specific playback gains through both music
   backends. Preserve each scene's composition, sound effects and interaction
   responses. Keep volume settings and crossfades consistent with those gains.
2. Waipoua's Attempt label is flat white, matching its title. Preserve the
   other scene colors and page-turn cover behavior.

The common digital music target is -46 LUFS at full master volume. First Snow
receives an additional -2 dB listening trim based on the owner's report;
physical iPhone listening remains the acceptance check. All 69 runtime WAVs
remain byte-identical to `957a5d0`. The measurement profile, runtime integration,
UI capture and exact verification are recorded in
`docs/evidence/2026-10-04-wanderfold-background-balance/README.md`.
No push, PR or merge is authorized. Continue local rollback commits and in-place
iPhone test delivery without clearing saves.


The fifth pass passed static analysis, **1,054 Mobile tests with four conditional
skips**, and full Node checks (375 Web / 11 API / 63 Contracts). The calibration
check also passed from a clean tracked-file export without FFmpeg. Signed iOS
Profile and Android Debug builds and both package audits passed; the app was
installed in place and launched on iPhone 16 Pro, iOS 26.6.1 (23G83). Functional
checkpoint: `fd83557`, followed by the documentation/evidence checkpoint.
Physical listening approval remains with the owner.


## 20. Main integration and PR conflict resolution — 4 October 2026

The owner authorized committing, pushing and maintaining PR #127 after the local
feedback passes, then approved the conflict-resolution plan. This supersedes the
historical no-push restrictions in sections 18–19 for this delivery; the PR itself
must remain unmerged. Integrate main with a merge commit and preserve all 19
already published feature commits without rewriting history.

- Retain the painted Wanderfold Home and nested Workshop navigation. Adopt
  main's retirement of the bundled workshop sample and four device experiments;
  keep published-stage and verified QR/PIN/link entry.
- Load Chapter 5 cue sheets alongside ordinary-map theme selection and deferred
  Alpine mountain modules. Preserve explicit indoor/outdoor theme behavior,
  story handoff and the module cache's memory ownership.
- Preserve retired-experiment completion history while removing only those
  retired continuations. Apply the exact Sheep Trail checkpoint migration to
  eligible saves in the same load, without resetting surviving progress.
- Keep the Web Wanderfold exports from main and the independently generated
  Mobile launcher icons. Regenerate the shared brand manifest from the combined
  generator; it must not overwrite the Mobile icons.
- Retain both ADR amendments, deployment/configuration changes and all relevant
  art, audio-balance and mountain-module checks.

Integration verification and recovery instructions are recorded in
`docs/evidence/2026-10-04-wanderfold-main-integration/README.md`. Earlier device
acceptance and test counts are historical evidence, not results for this merge.

The integrated tree passed clean Flutter analysis, 1,206 Mobile tests with four
conditional skips, 65 final targeted regressions/captures, the full root checks
(777 Web / 36 API / 76 Contracts / seven local-service tests), 50 desktop runtime
checks and compiled gameplay bridges. Signed iOS Profile and Android Debug
builds and both package audits passed. This integration was not installed on
the phone; previous physical feedback remains separate acceptance evidence.
