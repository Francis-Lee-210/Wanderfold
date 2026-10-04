# Web and Mobile test guide

This guide gives executable scenarios and **expected results**. It is not a
completed test report. Record Pass, Fail, Blocked or Not run for each scenario;
a retry that succeeds does not erase the original failure.

[README](../README.md) · [Mobile installation](DEPLOYED_MOBILE_TESTING.md)
· [Local setup](SWAYBOUND_TEAM_PLAYTEST_GUIDE.md) · [Deployed-service walkthrough](DEPLOYMENT_RUNBOOK.md)

## Version and source baseline

Use the submission's final `main` revision containing **both #142 and #145** for
the complete route below. This documentation was aligned with these source
revisions on 4 October 2026:

| Change | Inspected source | What the instructions depend on |
| --- | --- | --- |
| [#142 — Mobile campaign, input and audio](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/pull/142) | `d779e17dab0fd118928bd5ec4fb00bdb0a13d2be`; merged as `e95029e` | Audio-entry notice, Android menus/gallery, music-aware quiet preparation, scene/cameo fixes and rightward-only Slide |
| [#145 — Web Paper Theatre retirement](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/pull/145) | `206fce52af83337238e80b20291ed7ef9b404fd3`; includes main `e95029e`, awaiting merge at this source review | Three new-stage themes/eight scenes, Web-only availability rules, retained Pixel rendering, compatible API filtering, rightward-only Slide, and updated theme/sensor panels |

These are source references, not a claim that these exact revisions have been
installed on your phone or deployed together. The instructions describe the
combined target. **#145 at `206fce5` now includes #142 through main `e95029e`.**
Its Mobile, contracts and sensor-package trees match that main revision. This
supersedes the earlier `f35761d` snapshot, which did not include #142's final
changes. For an explicit pre-merge PR review, record `206fce5` as a PR build;
ordinary submission assessment should use final main after #145 merges. If
assessing main before that merge, record #145-only checks as **Blocked — source
not integrated**. Do not substitute an old Paper fixture for a retained-theme map.

For a fresh run, obtain the complete final `main` checkout as described in the
[installation guide](DEPLOYED_MOBILE_TESTING.md#obtain-matching-source-and-tools).
For an existing clean `main` checkout, use `git pull --ff-only` and record
`git rev-parse HEAD` from its root; stop if the update fails. Keep local edits and
device signing intact. If using a ZIP, record its source commit from GitHub and
download date instead; Git commands require a Git clone.

For a fully local run, build Web, API and Mobile from that same revision. For the
recommended hosted route, install a matching Mobile build and record the hosted
Web/API version if available, otherwise **unknown**. A source merge updates
neither an installed app nor the public service. #145 requires matching Web and
API deployment for its list filtering; an older server and newer browser bundle
are not the complete target. If the website offers Paper as a new theme or fails
the expected flow, record the discrepancy and use the
[local fallback](SWAYBOUND_TEAM_PLAYTEST_GUIDE.md). Assessors do not need hosting
credentials or production settings.

The documentation follow-up for these two PRs ran **no tests, builds or device
sessions**. The expected results below are for the assessor to reproduce; prior
dated evidence remains scoped to its own revision. Physical acoustic behavior,
repeated 5-1 → 5-2 handoffs, ferry-shore haptics and device frame pacing still need
device observations. The reported Android **2-3 · Chime Relay** unsolicited
**Take a breath** pause remains unresolved in #142's delivery record.

## Choose a test environment

**Recommended: native Mobile + the deployed website at https://wanderfold.app.**
Build/install the normal app, then use a desktop browser for authoring. No local
backend, database, same-network connection or ADB reverse is needed. Phone mobile
data is useful for verifying that this really is a public-network journey.

If the deployed website is unavailable, use the
[local fallback guide](SWAYBOUND_TEAM_PLAYTEST_GUIDE.md#choose-the-fallback-you-need)
for offline Mobile checks, local Web and supported local phone connections.
The same guide prepares an isolated environment for automated/negative tests.
Local and hosted accounts, snapshots and PINs are separate. A local mobile build
needs an explicit API override; normal builds keep using the public service.

### Before starting

- Record source SHA (`git rev-parse HEAD` for a Git clone), build mode, device model/OS, browser
  version and environment. If the hosted SHA is unavailable, write **unknown**.
  A new main commit does not prove the hosted deployment was updated.
- Install from the complete repository with the pinned SDK. Use `lib/main.dart`.
  Profile/release physical-phone observations are separate from debug/simulator
  checks. Never use a development preview as official campaign evidence.
- Use your own test account and stage. Keep credentials, PINs, QR tokens, reset
  links, precise location and device serials out of shared screenshots/logs.
- Use a landscape phone and a desktop browser at least 900 CSS pixels wide for
  full authoring. At narrower widths expect the documented save/export/navigation
  fallback rather than a full desktop editor.
- Preserve existing saves. **Restart game**, **Restart level**, **Reset journey**,
  uninstalling and clearing app storage have different effects. This guide never
  requires resetting a journey or clearing data.

## Mobile installation and offline campaign

Follow [Android/iPhone installation](DEPLOYED_MOBILE_TESTING.md), then run these
checks before involving the website.

| ID | Action | Expected result |
| --- | --- | --- |
| M01 | Launch the installed app in landscape | Wanderfold Home loads with visible main actions; no button requires scrolling off the Home screen |
| M02 | Choose Play Official Levels, wait for the notice, watch or explicitly skip the opening story on a fresh profile, then start 1-1 | The sound/headphones notice lasts two foreground seconds on each journey entry; it is separate from sensor calibration. Correct title/guide appear and normal unlock rules apply |
| M03 | Move with the floating joystick; use short/held jump presses | Responsive horizontal movement and the documented jump behavior; movement can coexist with Jump |
| M04 | Enter an authored hazard and retry | Death feedback and respawn follow the stage/checkpoint; the attempt count changes without losing earlier progress |
| M05 | Pause, release fingers, then Continue; background and return | Gameplay pauses and held input is cleared; deliberate continuation resumes play without a stuck movement/sensor action |
| M06 | Complete a stage, return to the journey, then reopen the app | Recorded completion/progression persists; an unfinished run resumes only where the stage's saved-checkpoint contract allows it |
| M07 | Open Settings → Controls; change size/opacity/side or action placement | Preview reflects changes; Save persists them, Undo restores the saved configuration, and dirty Back offers explicit choices |
| M08 | Enable reduced motion, adjust sound/haptics and reopen menus | Preferences persist and affect supported presentation; lack of hardware haptics must not be confused with saving failure |
| M09 | Disable network after installation and play a bundled stage | Campaign and local settings/progress remain available without account/API; online workshop operations may correctly fail |
| M10 | On Android, open the book icon labelled Story gallery in Your journey; on iOS, use the journey's story replay strip | Only unlocked stories can be replayed; replay does not clear a level or bypass the playable orchard |
| M11 | On Android, inspect compact chapter/stage selection, Settings groups and a short-screen pause menu | Stage selection remains reachable; Controls, Audio and haptics, and Motion and sensors can be opened; Save/Undo/Back preserve their stated effects |

Expected current content is eighteen story stages: fourteen campus tutorials
and Chapter 5 stages 5-1 through 5-4. Device experiment stages and camera colour/
brightness gameplay are retired. Six story sequences, their triggers, replay
and saved story progress are implemented in the current source. Use the
[complete walkthrough](MOBILE_WALKTHROUGH.md) for every stage, microphone
calibration point, Easter egg and story handoff. It also records the remaining
[device limitations](MOBILE_WALKTHROUGH.md#build-behavior-and-remaining-limits).

### Chapter 5 checks

Use normal progression or an already legitimately unlocked test profile. Do not
edit saves to manufacture progression evidence.

| Stage | What to exercise | Expected result |
| --- | --- | --- |
| 5-1 | Cave light/sound interactions, tilt/slide where prompted, ferry boarding and departure, pause/resume | Hints match the active mechanism; river and land transitions complete; audio/haptics and controls recover appropriately after leaving the ferry |
| 5-2 | Touch climbing, tilt response, sound-lit interactions, piton/rope protection, weather and checkpoints | Directional climbing remains distinct from voice; valid actions produce their authored effects; sensor errors remain explicit and recoverable or reportable |
| 5-3 | Scenic interactions, sandboarding/surfing/rowing, repeated allowed moments, Sky Tower departure and orchard | Context action is Interact, not Jump; the safe scenic route advances through its actual completion gates; orchard completion precedes entry to 5-4 |
| 5-4 | Orchard/watermill, cloak/thermal traversal, rescue/cooperation, return and final door | Authored gates and checkpoints work in sequence; the brush/final-door ending does not skip required interactions |

For each stage record the exact scene, last checkpoint, input and visible hint
when an issue occurs. A passed first tutorial does not validate all Chapter 5.

## Sensor permissions and recovery

Physical phones differ. Grant permission only when the app requests the relevant
feature and explains its purpose. Not every sensor has an OS permission dialog:
missing hardware, denied access and a failed stream are different states.

| Capability | How to try it | Expected behavior / limitation |
| --- | --- | --- |
| Tilt/rotation | Stand on the indicated mark or board; hold a comfortable neutral landscape grip, wait for calibration, then move gently | Mechanism follows the intended axis; recentering uses the new grip; large shakes are unnecessary |
| Magnetic heading | Use the indicated compass interaction away from strong magnetic interference | Heading responds with a quality/calibration state; gyro rotation alone is not proof of magnetic input |
| Microphone | Grant access and stay quiet until the preparation hint clears; initial calibration uses two seconds of usable input, and simultaneous music adds restoration/measurement time | Only ready input operates the puzzle; Chapter 5 may hold movement while preparing. Capture stops when its interaction ends |
| Camera | Start QR scanning and grant camera access | A readable code opens the configured server's playtest; denied camera access leaves PIN entry available |
| Proximity/light/pressure | Optional: use an existing supported Mobile map and capable phone; these are not offered in the new Web palette | Availability is explicit; iOS native ambient light is unavailable in this implementation; pressure is environmental input, not a guaranteed centimetre-scale lifting sensor. Record Not run when no compatible map is available |
| Coarse region | Optional: use an existing supported Mobile interaction; it is not part of the new Web-stage recipe | Permission and availability are explicit; it must not require travelling or exporting precise coordinates |

Ordinary gameplay uses context hints and native input. Browser sliders and
Sensor Studio diagnostics are separate tools; do not assume every gameplay
mechanism has an automatic touch fallback. Retired camera colour/brightness
mechanisms are not part of the current acceptance route.

### Quiet preparation with music

**When “Keep quiet 2s” or “Stay quiet for 2 s” appears, stay as quiet as possible.**
Avoid speech, claps, tapping the phone and handling its microphone until the
preparation hint finishes. This wait measures background sound before the puzzle.

The two-second headphones notice before the journey is an entry message, not a
microphone test. At a listening station, first allow the permission request,
then stop talking/tapping while the game measures background sound. When music
and microphone run together, playback becomes quieter during the initial
measurement, returns to its previous level over about 400 ms, and is measured
again before sound actions become active. Keep quiet through **Stay quiet while
music returns.** The total wait can exceed two seconds; use the readiness hint,
not a stopwatch, to decide when to clap or speak.

If the hint reports loud background pickup, lower speaker volume or use
headphones and retry the preparation. Pause, backgrounding or changing regions
can require fresh calibration. A denied, missing or unreliable microphone never
counts as successful silence. The [location table](MOBILE_WALKTHROUGH.md#exactly-when-to-stay-quiet)
lists every official listening section and what to do after it is ready.

### If permission is denied

1. Read the current hint. Pause if a system dialog interrupted the game.
2. If access is permanently denied, open the phone's app permissions/privacy
   settings for **Wanderfold**, allow the required permission if you choose, then
   return to the app. The exact OS menu name varies.
3. Continue/re-enter the interaction and follow its Start/Use prompt. Recalibrate
   motion or microphone input instead of reusing a stale baseline.
4. For QR scanning, use the six-digit PIN if you do not want to allow the camera.
   For unsupported sensor hardware, record Blocked/Unsupported and choose a
   supported stage; repeatedly requesting permission cannot add hardware.

### If the app says “Sensor operation failed. Stop and start again.”

1. Note the complete message and active source, for example `tiltX`, plus the
   stage/scene and whether the failure followed pause, backgrounding or permission.
2. Pause, release controls and stop/re-enter that interaction. Use its retry or
   restart-input action when offered. Hold the phone neutral during recalibration.
3. Check the corresponding OS permission and that the app is foreground. Close
   another app using the microphone/camera if it is blocking acquisition.
4. If the error persists, return safely to the journey and reopen the stage; if
   still necessary, fully close and relaunch **the game**, then try again. Preserve
   its storage and progress. An unfinished run may return to its saved checkpoint.
5. If it repeats, record **Fail**, device/OS, build SHA and reproduction steps.
   Restarting is a recovery attempt, not a guarantee or evidence of a fixed bug.

Do not disable certificate validation, weaken API security, reset all progress,
or reinstall simply to bypass a sensor failure. Repeat a successful recovery
scenario after pause/background to establish whether the fix is durable.

## Web accounts and authoring

Use the deployed site for an ordinary demonstration, or the exact local URL
from `local:status` for development. Start with a fictional disposable stage.

| ID | Action | Expected result |
| --- | --- | --- |
| W01 | Open the site signed out; browse available public pages | Page loads over the expected origin; private authoring still requires sign-in |
| W02 | Register with username, email, or both | Valid inputs create the appropriate account; invalid password/confirmation is explained; email-based access follows verification |
| W03 | Verify email and sign in | Hosted mail goes to the supplied real inbox; local mail goes to Local Inbox at 8025. Links stay in the correct environment |
| W04 | Open My stages; use the beginner recipe below with Glowworm gouache / outdoors | Only Glowworm, Alpine and Round Door are offered for new stages; the new 32 × 18 Glowworm map is empty and belongs to the current account |
| W05 | Place terrain, one spawn, one goal and a short safe route; inspect Authoring checks | Structural problems are explained; a valid map becomes eligible for the intended operation. Validation does not prove solvability |
| W06 | Move/resize permitted materials; connect compatible mechanisms; Undo/Redo | Canvas/properties stay consistent; cancellation and undo do not leave unintended links or geometry |
| W07 | Change map size and review affected content | Preview and explicit confirmation explain loss; invalid structural changes are blocked rather than silently corrupting the map |
| W08 | Save draft, wait, reload and reopen it from My stages | Acknowledged revision and content persist; local recovery is not falsely reported as a database save |
| W09 | Create a named Saved Version, edit/save the Working Draft, then inspect/restore the earlier version | Saved Version stays fixed; restoration creates a new draft revision and preserves the original version |
| W10 | Export JSON, import into a separate test draft and compare | Supported data validates and preserves intended content; invalid/retired content is explained rather than executed |
| W11 | Follow internal links or Back with unsaved changes; choose Keep editing | Editor and work are retained; an explicit leave follows the documented recovery behavior |
| W12 | Open the same draft in another tab or allow a session to expire | Ownership/session/recovery controls prevent silent cross-tab or cross-account overwrite; retry/re-authentication preserves recoverable work |
| W13 | Archive and restore your disposable stage | Stage moves between the appropriate lists without being treated as permanent deletion |
| W14 | Open Learn, keyboard-navigate menus and resize below desktop editing width | Help/navigation remain usable; narrow-screen behavior is explicit and does not claim full mobile editing |
| W15 | Open Theme/Scene choices and inspect Web materials/Learn | Exactly three themes and eight scene choices across them; Paper-exclusive entries are absent and Sway ferry remains available in each retained theme |
| W16 | With an existing compatible legacy Pixel map, inspect geometry, selection and saved preview | Existing Pixel terrain/components and editing overlays remain visible; Pixel is not available for new-stage creation. Record Not run if no such map is available |
| W17 | Expand Theme and scene, scroll its settings and the material list separately, then keyboard-navigate the category row | Settings open directly below the button; search/categories and material choices remain reachable. Arrow keys move category focus; Enter/Space activates the focused category. Merely expanding the panel does not change the theme |

Use ordinary clicks for public acceptance. Run cross-account attack fixtures,
rate-limit tests and bulk requests only in isolated local/staging environments.
Forgotten-password and email-change tests send real mail on the hosted site; use
an inbox you control and follow the on-screen re-authentication requirements.

## Build your first playable stage

This small, flat stage provides one repeatable starting point for browser play,
saving and phone results. It uses touch/keyboard movement only. Assess real
sensors separately in the official campaign, starting with 1-2 for tilt and
the [listening-stage walkthrough](MOBILE_WALKTHROUGH.md#exactly-when-to-stay-quiet).

1. Sign in and open **My stages**. In **Name a new stage**, enter
   `Assessment first run`. Keep **Theme: Glowworm gouache** and **Scene: outdoors**,
   then select **Create stage**. Use a new name for a later independent run.
2. The editor opens an **empty 32-column × 18-row map**. It has no starting point,
   exit or floor yet. Keep the initial dimensions. Turn on **Grid** above the
   canvas and use **Fit map** below it so the whole boundary is visible.
3. Search the palette for **Earth** and select it. Choose the **Rectangle** tool
   in the toolbar. Paint the bottom three rows continuously from the left edge
   to the right edge: drag from cell **(0, 15)** to **(31, 17)**. The coordinate
   readout below the canvas shows the cell under the pointer. Coordinates start
   at **(0, 0)** in the top-left; rows increase downward. Release the pointer to
   finish the stroke. This must be terrain, not decoration.
4. Clear the search and search **Traveller start**. Select the material and
   click once in empty cell **(2, 14)**, immediately above the floor. Search
   **Exit light**, select it and click once in **(29, 14)**. Keep the default
   one-cell size. Place exactly one of each; do not paint Earth over them.
5. To correct a position, use **Select**, click the component, then open
   **Details → Advanced → Placement** and set **Column** and **Row**. Press Enter
   or leave each field to apply it.
   **Undo** reverses an accidental placement or terrain stroke. Keep the entire
   corridor between the start and exit clear of hazards and gaps.
6. Check **Details → Authoring checks**; expand it if a component is selected.
   Expected: **Ready** and **Start, exit and layout checks pass.**
   If it lists a missing/duplicate start or exit, correct
   that item. Structural readiness does not itself prove the route is playable.
7. Select **Save draft** and wait for **Saved · revision N**. Record the actual
   number; do not assume it is always revision 2. Then follow **Computer
   playtest** and **Web-to-mobile round trip** below using this same saved stage.

| Part | Exact layout | Expected effect |
| --- | --- | --- |
| Earth terrain | Columns 0–31, rows 15–17 | A continuous floor with no gaps |
| Traveller start | Column 2, row 14; 1 × 1 | The traveller appears above the left side of the floor |
| Exit light | Column 29, row 14; 1 × 1 | Walking right into it finishes the stage |
| Remaining space | Empty; no sensors, hazards, links or extra entities | No microphone or motion prerequisite blocks this first connection trial |

If placement is refused, read its message and check that the intended cell is
inside the map and above the Earth. If the traveller falls, return to the editor,
repair a missing floor cell, save, and create a new phone snapshot after the
browser route succeeds. Artwork in the background is not collision terrain.
Do not use an old Paper JSON example as a shortcut for this Web route.

### Find theme settings and materials

In the editor, **Theme and scene** is a bordered disclosure button at the top of
the palette. It starts collapsed. Open it to reveal the Theme/Scene selectors,
preview and available theme actions immediately underneath. Scroll **inside
that settings panel** if a control is below its visible area. The material list
has its own scroll area; scrolling materials does not reveal theme settings.
In a short window, the upper control group can also scroll to keep search and
categories reachable. Collapse Theme and scene to give materials more room.

The category tabs occupy a single horizontally scrolling row. Use the row's
horizontal scroll, or focus a category and use Left/Right, Home/End followed by
Enter/Space to activate it. **Search palette** searches across categories.
Expanding or closing settings does not apply a theme change. If you select a
different theme, read the change preview and use its Apply/Cancel decision;
keep Glowworm outdoors for the beginner recipe.

## Content compatibility

The official Mobile campaign and Web's authoring palette have different scopes.
The following differences are intentional in the combined #142/#145 source.

| Content | Web behavior | Mobile / recovery expectation |
| --- | --- | --- |
| New Glowworm stage | **Glowworm gouache**: **outdoors**, **cavern** | Supported Workshop snapshots can be played on Mobile |
| New Alpine stage | **Alpine gouache**: **rainy foothills**, **snowline**, **upper mountain**, **climbing wall**; starts at 32 × 64 | Supported snapshots use the same authored rules; painted mountain scenery does not automatically add collision |
| New Round Door stage | **Round door gouache**: **pastoral**, **volcanic** | Supported snapshots remain playable on Mobile |
| Paper Theatre / schema-version-1 maps | Hidden from Web collections and community lists; direct editor/public links, import, recovery, restore and computer play show the Mobile-only restriction before map interaction | Existing data remains stored; supported Mobile QR/PIN and published-version access retain their normal permissions/expiry. The campus campaign remains playable |
| Existing Pixel maps | Legacy geometry/previews remain supported when the map otherwise meets Web availability rules; Pixel is not a new-stage theme | No forced theme conversion or snapshot rewrite |
| Maps with Paper-exclusive components | Web blocks maps containing Prism wheel, Echo bellows, Pitch bloom, Uncover ward, Ambient light bloom, Pressure island, Region constellation, Intermittent rock current or Quiet crystal | These Web exclusions do not remove the corresponding supported Mobile content. Use the relevant Mobile route |
| Old decoration arrays | Retained in saved documents/exports; their old appearance is Mobile-only | No silent data deletion when Web omits their rendering |
| Tilt slide reach | Only rightward Slide definition version 1 with **Slide speed**; no direction or upgrade control | Enter the marked reach, establish fresh neutral, then tilt right. Retired Slide definition version 2 is rejected |

**Level document version 2 remains supported.** The removed Slide *component*
definition version 2 is a different version field. Do not reject every V2 map or
edit its JSON version number to bypass validation. If an older snapshot contains
that retired Slide, its author must revise a Working Draft to use supported
rightward reaches, check the route, save, and create a new snapshot. Existing
fixed/published bytes and their identity stay unchanged.

For an existing Paper map, the Web restriction does not mean the data was deleted.
Use the original valid Mobile link/PIN if you already have one. Web cannot issue
a fresh session through a blocked editor. For a fresh assessment, use the
Glowworm recipe above. If no legacy fixture is available, record compatibility
scenarios as **Not run**; they are not prerequisites for the first trial.

When trying an unavailable import or recovery, keep the current draft and retain
the original recovery export. Expected: a clear restriction, no map mounted for
editing/play, and no automatic conversion of the old document. Mobile support
does not guarantee that every old component/runtime combination is still valid;
the retired Slide rule applies independently.

New Workshop ferries, tilt rails and elevators can have a moving marked area.
Stand on the deck to be carried. On first entry, follow calibration; after leaving
and re-entering, follow **Use platform** when offered to start fresh input.
Older official platform versions use their own entry behavior. For Folded wind,
follow the field's axis and displayed input hint. These newer traversal controls
remain available; withdrawing Slide V2 does not withdraw all V2 mechanisms.

## Computer playtest

1. Open the saved beginner stage and select **Play → On this computer**. If the
   label/theme choices differ, check the version baseline instead of assuming
   an older deployment is the documented build.
2. Follow the on-screen keyboard controls. Movement uses the displayed left/right
   bindings; Space is the keyboard jump action. Use the player's equivalent
   controls for sensor mechanisms when provided.
3. For the flat beginner stage, move right along the floor into Exit light.
   Expected: stage completion. Choose **Return to editor** afterward. Use a
   separate authored challenge for failure/retry checks; this first map has no
   deliberate hazard.

Expected: the map and theme match the selected draft, the shared simulation
responds consistently, and returning to editing preserves the draft. A browser
run can test unsaved work and is not automatically a phone-result receipt or an
approved publication. Equivalent inputs establish mechanism behavior, not real
microphone/motion performance.

### Use the browser's sensor panel

The flat beginner map has no sensor controls, so an absent sensor panel is
expected. For a supported map with sensor mechanisms:

1. Move into the mechanism's marked area or board the vehicle. In **Sensor
   controls**, nearby controls open first. Use **Focus mechanism** to locate a
   particular object, **Show all controls** to inspect the whole list, or **Pin**
   to keep a control open. Running input stays visible. Focusing an object helps
   find its controls; the traveller must still satisfy its activation rules.
2. Scroll inside the sensor panel on a short window. Read the mechanism's live
   feedback/progress. Expand **Action & reach** for the requested action, marked
   area's location/size and shared-input explanation; those details start folded.
3. Use the displayed equivalent controls and watch the actual response in the
   map. For a Slide reach, return tilt to neutral before using **Tilt right**;
   there is no left/bidirectional Slide mode. For overlapping wind fields, choose
   **Wind field to control** before operating its input. A boarded platform owns
   live control until you leave its deck.
4. Use **Stop all sensor input** when you want to release active inputs. For a
   normal playthrough, continue using live controls and reach the exit.
   **Advanced tools → Inspect mechanism** is an optional isolated preview: it
   pauses the traveller and offers **Keep result & play** or **Cancel preview**.
   Keeping a preview result is not a full-stage completion or a phone receipt.

Expected: feedback remains readable, controls/details can be reached without
losing the game view, and the correct marked object responds. Keyboard focus on
a slider, button or **Action & reach** disclosure operates that UI element rather
than movement/jump shortcuts. Return focus to the game view for gameplay keys.
These controls simulate phone input; assess real sensors separately on Mobile.

## Web-to-mobile round trip

Run the whole sequence with a short, solvable map first. Keep the computer's
phone panel visible while using Mobile.

| Step | Action | Expected result |
| --- | --- | --- |
| 1 | Finish the beginner recipe, Save draft and wait for acknowledgement | A known saved revision exists; record its title and revision |
| 2 | Choose Play → On phone → Create playtest; review the saved revision and confirm Create phone playtest | Panel shows QR, six-digit PIN, expiry and fixed snapshot identity |
| 3 | If there are unsaved edits, use Save draft and create phone playtest, or deliberately choose Use saved revision N | Snapshot uses an acknowledged saved state, never silently includes later unsaved edits |
| 4 | In Mobile open Workshop → Enter workshop playtest → Scan workshop QR | App resolves against its configured API; title, Draft revision N, content hash and expiry match Web |
| 5 | Alternatively enter the PIN in Six-digit PIN or playtest link and tap Load playtest; repeat separately if assessing both entry methods | Same fixed content resolves while the session is valid; camera access is not necessary |
| 6 | Select Play verified snapshot and walk right into Exit light | Completion is saved locally and delivery status is shown; opening the level alone produces no successful completion claim |
| 7 | Select Refresh results on Web and inspect Results for revision N | Client-reported pass belongs to that exact session/snapshot. This reports the app's completion; the sensor-free beginner map is not evidence of physical sensor use |
| 8 | Edit and save the Web draft, then reopen the existing phone snapshot | Old snapshot remains unchanged; a new test must be created to test the changed content |

The Mobile entry page can be titled **Local playtest** and refer to a local map
editor even when using the normal deployed service. That label does not change
the app's destination or require a local server. Use **Play verified snapshot**
for the actual run; **Replay this snapshot** is a separate replay tool. Loading
the stage is not enough to create a successful result.

Temporary playtest sessions expire after 24 hours unless revoked/replaced sooner.
Creating a new session for the same map can invalidate its prior access. Keep the
existing session if you are only retrying a result; repeatedly creating new ones
can defeat that recovery.

### Offline completion and pending delivery

Load the snapshot while online. Disable the phone's network, finish the short
stage, and inspect the saved/pending status. Re-enable the network and use
**Retry sending results** on completion or **Retry pending results** on the entry
page, then **Refresh results** on Web. If local saving itself failed, first use
**Retry saving result**; **Leave without saving result** deliberately abandons
that unsaved result and is not a successful recovery.

Expected: a locally saved completion retries with its original identity and is
not counted repeatedly. Expiry/revocation may reject delivery; that is different
from losing the completion locally. Do not claim an unfinished game resumes after
process termination unless that route explicitly supports it. Do not force-close
while the app is reporting an unsaved result; first follow its save/retry action.

### Expected failure checks

| Situation | Expected outcome |
| --- | --- |
| Wrong PIN or expired/revoked session | Clear rejection; no unrelated stage is loaded |
| Local PIN used in a public build | It cannot resolve that local session; correct the environment, not the PIN security policy |
| Camera permission refused | PIN path remains usable |
| Network unavailable before loading | Explicit connection failure; retry once connected |
| Unsupported schema, content hash or runtime combination | Validation rejects the document; do not bypass it |
| Return from background during sensor gameplay | Gameplay/input resume deliberately; no stale held input or hidden capture |
| Result waiting after completion | Preserve local result, confirm network/session and retry; inspect server receipt before claiming success |

## Community and fixed versions

Public browsing can be demonstrated against already approved content. Use your
own disposable content and an authorized independent moderator for a full
publication lifecycle; otherwise record moderation steps as Blocked, not Pass.
Web lists exclude Paper content and use each fixed version's own theme. Mobile
can still access eligible Paper content through its normal supported routes.
Use a retained-theme stage for the Web publication walkthrough.

1. Author saves a valid candidate and creates a Submission, following any
   playtest prerequisite shown by the current UI.
2. A different authorized moderator reviews it. Self-review must be rejected.
3. After approval and publication, an ordinary reader opens the Approved Version.
4. On Mobile use **Published stages** or that version's fixed link. Complete an
   issued run and check its public-result delivery separately from temporary
   workshop results.
5. Author changes the Working Draft. The previously approved version must retain
   its content and version link.
6. Where authorized, verify unpublish/block and report handling. Do not manipulate
   another author's production content for a test.
7. Try forum/feedback/ranking features with fictional local fixtures or appropriate
   real feedback. Confirm edit ownership, visible status and navigation. Do not
   post placeholder content to the public community just to fill a checklist.

Expected: public availability depends on the publication/review state; private
working content remains private; a later draft does not replace fixed content.
A public run's grant/result queue is distinct from a 24-hour temporary playtest.

## Automated verification

Prepare the [local environment](SWAYBOUND_TEAM_PLAYTEST_GUIDE.md), including the
pinned Node/npm/Flutter SDK, dependencies and isolated PostgreSQL. Commands below
run from the repository root. Export `SWAYBOUND_FLUTTER_SDK` in this terminal.

### Core suites

```sh
bash scripts/node-tool.sh npm run check
bash scripts/node-tool.sh npm run test:desktop-playtest --workspace @journalocracy/web
bash scripts/flutter-tool.sh analyze --no-pub
bash scripts/flutter-tool.sh test --no-pub --concurrency=2
```

Expected: commands exit zero; analysis has no errors; test failures are zero.
Record conditional skips and warnings explicitly. `npm run check` includes asset/
audio consistency, lint, TypeScript checks, workspace tests and production builds;
it does not include the separate database suite or all browser checks.

### Real PostgreSQL integration

```sh
bash scripts/node-tool.sh npm run db:migrate:test --workspace @journalocracy/api
bash scripts/node-tool.sh npm run test:integration --workspace @journalocracy/api
```

Expected: all committed migrations apply to `swaybound_test`, and the suite passes
without silently skipping missing infrastructure. `TEST_DATABASE_URL` must identify
the isolated loopback test database. Never substitute the hosted database URL.
See [API verification](../apps/api/README.md#verify) for listener-specific smoke
checks, their disposable data and their distinction from real gameplay.

### Browser acceptance

Install the pinned Playwright browser engines first:

```sh
bash scripts/node-tool.sh npx --no-install playwright install chromium webkit
```

Linux may also need Playwright's documented OS dependencies; the CI workflow uses
`install --with-deps`. Use the approved machine/package-management route for
system dependencies. Then run representative suites:

```sh
bash scripts/node-tool.sh npm run test:responsive --workspace @journalocracy/web
bash scripts/node-tool.sh npm run test:project-navigation --workspace @journalocracy/web
bash scripts/node-tool.sh node apps/web/scripts/identity-browser-check.mjs
bash scripts/node-tool.sh node apps/web/scripts/saved-versions-browser-check.mjs
bash scripts/node-tool.sh node apps/web/scripts/issue50-browser-journey.mjs
bash scripts/node-tool.sh node apps/web/scripts/authorization-browser-check.mjs
bash scripts/node-tool.sh node apps/web/scripts/deployment-browser-check.mjs
```

Read each suite's README/environment prerequisites before running it. Some use
intercepted fictional responses; others start isolated real API/database
processes. Preserve dated evidence by setting the documented suite-specific
evidence-directory variables to fresh paths; see the
[Release checks workflow](../.github/workflows/release-check.yml) for the exact
variables, order and authentication-window separation. Back-to-back real-account
suites may share a rate-limit window; record/respect it rather than removing
protection, weakening assertions or treating retries as independent proof.

Expected: the selected browser matrix completes, its assertions pass, and the
saved evidence matches its source revision and environment. Browser fixtures
are not public deployment or physical phone acceptance.

### CI, packaging and release

- [CI checks](../.github/workflows/ci.yml) select checks by changed scope; a docs-only
  success does not imply every product suite reran.
- [Community acceptance](../.github/workflows/community-acceptance.yml) and
  [Release checks](../.github/workflows/release-check.yml) have broader fixtures.
- Release checks are manually dispatched for the chosen source revision and
  include full checks plus a separate Docker image job. They do not deploy.
- Build/install Android and, where tested, iOS using the Mobile installation guide.
  An APK or signed app alone does not establish launch, gameplay or sensor behavior.

For performance, record build mode, actual device, map, warm/cold state, frame
observations and repeatable timing. Keep browser automation readiness/interaction
latency separate from pure rendering cost. Run load tests only in an authorized
isolated environment and state the workload and acceptance budget in advance.

## Troubleshooting across components

| Symptom | Diagnosis and next action |
| --- | --- |
| Website works, app cannot load PIN | Confirm identical public/local destination, supported content and session validity; rebuild an app with stale API settings |
| Map looks older than editor | Check saved revision/snapshot identity; unsaved edits and later draft saves do not mutate existing snapshots |
| No email | Hosted: check the intended inbox/spam and correct address. Local: open Local Inbox at 8025. Do not repeatedly resend into throttling |
| Reset/verification link rejected | Confirm latest valid link and environment; consumed/expired tokens should be rejected. Request a fresh one through the normal flow |
| Browser says connection/session changed | Follow its check/sign-in flow and preserve work; do not treat browser recovery as a server save |
| Editor unavailable on phone browser | Use a desktop-width computer browser; install the native app for mobile gameplay |
| Theme/Scene choices seem missing | Open Theme and scene at the palette top and scroll its settings area; the separate material list does not contain those controls |
| Browser sensor action/reach instructions seem missing | Scroll the Sensor controls panel and expand the mechanism's Action & reach. A movement-only map correctly has no sensor panel |
| JSON rejected | Record the schema/component/runtime error and use supported current content; do not remove validation |
| An old Paper map has disappeared from Web | Check the Mobile-only restriction; existing data is retained. Use supported Mobile access or create a new retained-theme Web stage |
| An old Slide snapshot is rejected | Slide definition version 2 is retired. Ask its author for a revised rightward-Slide draft and new snapshot; do not alter immutable snapshot bytes |
| Web still offers Paper or newer lists fail | Record the visible version mismatch; #145 needs compatible Web and API builds. Use the final integrated source with the local fallback |
| Music becomes quiet or movement waits at a listening region | Remain quiet through initial calibration and music restoration/measurement; lower speaker volume or use headphones if the hint requests it |
| Android 2-3 unexpectedly shows Take a breath | This remains a known unresolved report. Follow Continue/retry, record whether it repeats and preserve progress; do not assume a successful retry fixes it |
| Sensor permission or stream failure | Follow the ordered recovery instructions above; persistent failure remains a reportable failure |
| App slow on first launch | Separate startup/assets/network from ongoing frame behavior and compare profile/release on the real device; record evidence |
| Stage cannot be completed | Include stage title, scene, checkpoint and exact actions; retries or a test harness are not proof of a human-solvable route |
| Local launcher fails | See the local guide for ports, lsof, PostgreSQL tools, environment and Bash/WSL boundaries |

## Record the result

Copy this table into a new dated evidence record. Do not overwrite prior results.

| Field | Record |
| --- | --- |
| Date and tester | Actual test date and contributor |
| Mobile source / Web deployment | Full SHAs, or explicitly unknown for a deployed version |
| Environment | Hosted/local, browser, device model, OS, profile/release/debug |
| Scenario | Test ID, stage/map/version, input source and prerequisites |
| Expected | The observable outcome from this guide |
| Actual | What happened, including timing and error text |
| Result | Pass / Fail / Blocked / Not run |
| Evidence | Sanitized screenshot/video/log link |
| Recovery / follow-up | What was tried, whether repeatable, linked issue |

A sensor retry, account recovery or pending-result delivery should record the
initial failure and subsequent recovery separately. Exclude credentials and live
capability tokens. Document limitations instead of replacing missing physical
observations with simulator or synthetic input results.
