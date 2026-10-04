# Wanderfold Workshop: local Web authoring guide

This guide covers the implemented desktop editor and its real local account/database integration. Immutable temporary playtests and mobile result return are connected; use the [fixed Firstlight demonstration](SWAYBOUND_RUN_REPLAYS.md#first-demonstration-firstlight-quay) to reproduce that local journey. The [community guide](SWAYBOUND_COMMUNITY_GUIDE.md) covers local submission, independent review and version browsing. These local flows do not establish physical-device or public-deployment acceptance.

## Start locally

From the repository root, run:

```bash
bash scripts/node-tool.sh npm run dev --workspace @journalocracy/web -- --host 127.0.0.1 --port 5173 --strictPort
```

Start the database, API on `127.0.0.1:3000` and mail viewer on `127.0.0.1:8025` using [the local backend guide](SWAYBOUND_LOCAL_BACKEND.md). Open `http://127.0.0.1:5173/`. Use the same browser profile and origin to recover the same draft. Sign in with a verified account to create or open a stage. Public Community browsing remains available without an account. New database projects begin empty; normal authoring entry does not create anonymous local data.

**New sheet** replaces the open project's content with an empty sheet as one undoable operation; it does not create a separate database project. Use **My stages → Create stage** for a separate project. Import is also undoable within the current session. Undo history is bounded and is not restored after a reload.

## Accounts and database saves

Create a local test account, open the local inbox and follow its verification link, then sign in. New and reset passwords require 8–128 characters with an ASCII uppercase letter, lowercase letter and digit. Enter the same value in Password and Confirm password; each field has its own Show/Hide control. Existing account passwords remain accepted at sign-in. Forgot password sends a recovery link only to the local mail capture; it sends no external email. Resetting the password revokes existing sessions. Reset tokens are removed from the Web address bar and never stored in browser recovery.

My stages lists the current account's Web-available projects with revision and save time. New stages default to **Glowworm · outdoors**; Glowworm, Alpine and Round Door offer all eight scenes with 28/29/23 components. Paper Theatre and implicit-Paper V1 maps are Mobile-only. They are hidden from active/archived lists, Saved Versions, public/author pages, rankings and administrator queues. Direct links show an availability notice without mounting an editor, preview or computer player. Create, open, archive and restore use actual PostgreSQL data. Archive keeps the document; both archive and restore advance the revision. Pagination loads additional stages without replacing the current page.

The editor shows **browser recovery** separately from **database revision/unsaved changes**. Click **Save draft** to save; changes made while a request is pending remain unsaved after that earlier request succeeds. Saves use the last acknowledged database revision, not the latest revision guessed from another response. Downloaded documents and their canonical hashes must match before opening.

If browser recovery fails, the footer offers **Retry browser recovery**. Export JSON before closing if the retry still fails. Opening Phone playtest & results or Publish shows the same failure inside the panel; saved playtest results and publication history remain inspectable. A new Level Snapshot or Submission still requires a valid account session and a clean, acknowledged database revision. An uncertain retry keeps its original request and saved revision even if the Working Draft has changed since then.

Reload and resize confirmations keep keyboard focus inside the dialog. Escape cancels when the dialog is idle, and closing returns focus to the control that opened it. A busy operation cannot be cancelled by Escape. Reloading a conflicting Working Draft checks that another tab has not changed its browser recovery before discarding the open edits.

On a conflict, current edits remain visible. **Duplicate level** creates a separate project and keeps the current editor open. Failed copy requests retain the same request key and submitted document for retry, so a lost response does not create duplicates. Later edits stay in the current editor; find the acknowledged copy in My stages. **Reload database version** requires explicitly discarding current edits; export or save a separate copy first if needed. There is no automatic merge.

Local recovery is keyed by account ID and project ID, including its base database revision. Stale recovery opens as an explicit conflict. Leaving the editor flushes the latest recovery before navigation, and failures leave the map open for export or an explicit decision to leave. Another tab changing the signed-in account triggers a session refresh and recovery flush. Requests also carry an account precondition checked by the server against the actual session, preventing an old tab's map from being created under a new account after shared cookies change.

A previous browser draft appears as a preservation card in signed-in My stages. Export its newest valid JSON, or explicitly confirm **Import into this account** for an available map. Paper recovery is export-only. Account/project-scoped Paper recovery is rejected while the server draft remains open, with **Export unavailable recovery JSON** for the original map. Both alternating browser copies stay unchanged. Cancellation, failure and success retain original anonymous browser copies. An uncertain retry uses the same stored request, and **Open imported stage** opens the acknowledged project without duplicating it. Damaged copies offer a raw recovery export. There is no automatic assignment on sign-in. Web does not open, restore or convert V1/Paper data; Mobile and direct API compatibility remain intact. No immutable version changes.

## Saved Versions

Open **Saved Versions**, enter a name and optional notes, then choose **Save draft and create version**. The acknowledged revision is used for capture. The secondary **Use current saved revision** option excludes unsaved edits. Each entry preserves its exact document, source revision, thumbnail and save time. Paper is filtered by the fixed version's own document, even if the current draft changed theme. Structurally valid unfinished available maps can be previewed; **Play here** needs playable content and always reads the selected fixed version. **Duplicate level** creates an independent project from that version. Unavailable versions cannot restore over the open draft.

**Restore to draft…** advances the mutable Working Draft revision while preserving all fixed versions, phone results and Approved Versions. With unsaved edits, **Save backup version, then restore** first saves and captures a named backup; **Discard unsaved edits and restore** explicitly replaces them. **Cancel restore** leaves editor history and content intact. Conflicts or account changes retain open work and offer recovery; they never apply a late response to a different account. The panel's **?** opens the relevant guide without clearing its form or selection.

## Build and edit

The left palette has category tabs for Building blocks / decor, Journey, Hazards, Moving mechanisms and Sensor stations. Search, tabs and a short Theme/Scene summary stay above the independently scrolling materials. Theme settings and full compatibility notes start collapsed. Left/Right moves focus between tabs, Home/End jumps to the ends, and Enter/Space selects the focused tab. Search finds displayed component and material names across every category, with category labels on results; Clear search returns to the category selected before searching. The legacy compass beacon remains editable through Scene contents and the inspector, but is no longer offered for new placement or search. Browsing and searching do not edit the map or add undo history. Terrain, Behind and In front still select the paint layer independently. Earth blocks movement. Ledges represent one-way platforms. Behind/In front only offer None to clear historical decoration; old arrays remain portable and never become collision terrain.

Each material has a distinct icon beside its name. Theme mapping follows the
material across the palette, search, Details, map and play. Spike icons show the supported face and tip direction; solid
pieces and open region frames distinguish terrain from effect reaches. Light
sources and sensor stations use their own silhouettes. Click or drag the icon
as part of its labelled component button; terrain and decoration icons retain
the selected paint layer. Empty and None remain separate clearing choices.

Click a component in the palette, then click the map to place it. On desktop, you can also drag a component button onto the map. The ghost shows its body, generated track and Marked shore; the message beside the map explains invalid locations. Release on the map to place it as one undoable edit. Escape, pointer cancellation, focus loss or release outside the map cancels without editing. Dragging an existing Traveller start or Exit light moves that object while keeping its identity.

| Tool | Action |
| --- | --- |
| Select | Click/drag a component; Shift-click adds/removes a group member; drag empty space for a region |
| Brush | Continuous interpolated stroke; a completed stroke is one undo |
| Line | Drag between endpoints |
| Rectangle | Drag opposite corners for a filled rectangle |
| Fill | Fill a four-neighbour connected region on the current layer |
| Erase | Clear cells; terrain erasure also removes any complete component touched |
| Pan | Drag the viewport; middle-button dragging also pans |

Scroll pans. Ctrl/Command + scroll zooms around the pointer. The bottom controls zoom around the viewport centre or fit the map. Escape, pointer cancellation and window focus loss discard unfinished gestures. Invalid edits leave the document unchanged and show the validation error.
Choose tools from their labelled toolbar buttons. Click a button or move focus between buttons with the toolbar arrow keys, then press Enter or Space to activate it. Ctrl/Command + C copies and Ctrl/Command + V pastes through the editor's internal clipboard. Ctrl/Command + Z undoes; Ctrl/Command + Shift + Z or Ctrl + Y redoes. These editor commands apply while working on the map; focused text fields, palette controls, dialogs and desktop playtest controls keep their own keyboard behavior.

Select components to edit their position, footprint and parameters in the right inspector. Numeric fields commit on Enter or leaving the field; Escape restores the previous value. Arrows move the selected group one tile. Text inputs retain normal typing shortcuts. Scene contents provides a list for selecting components without aiming at small symbols.

Directional spikes attach their base to a physical surface: **Upward spikes** sit
above it, **Downward spikes** hang below it, **Leftward spikes** attach to its
left face, and **Rightward spikes** attach to its right face. Place near the
correct face; within one tile, the preview snaps to the adjacent clear cell.
The displayed preview coordinate is the committed coordinate. Upward spikes
may also sit on a one-way ledge. Decorations and sensor regions are not solid
supports; only actual fixed collision faces can support a spike.

Moving and pasting spikes requires the same attachment. Copy the supporting
terrain with a region, or move a fixed supporting component and its spike as a
group. Remove or reposition the spike before erasing, resizing or moving its
support away. An invalid operation keeps the whole draft and undo/redo history
unchanged. Existing imported maps retain their original spike geometry; the
attachment rule applies when authors place or reposition spikes.

**Limestone slope** uses its selected theme's ground material. Place its low end beside lower ground and its high end
beside raised ground for a continuous surface. **Rise toward right** chooses
which end is higher; the triangular fill, placement/move previews and desktop
playtest follow that direction. The visual material does not change the slope's
existing movement rules.

The cracking limestone ledge, low limestone arch, falling rock reach, avalanche
chute, blizzard and dangerous fall reach use theme artwork where available.
The cracking ledge is a thin temporary support;
the arch hangs from the ceiling. Open coral outlines, downward marks and wind
ribbons show dangerous regions while leaving the terrain visible. Those
regions do not become platforms. Desktop playtest shows cracks, collapse and
falling rock/snow from the actual simulation. Legacy Pixel uses neutral geometry.

The eight Cave, Alpine and Round Door scenes now share ten traversal
components: **Flame vent**, **Tilt slide reach**, **Compass bridge**,
**Dangerous fall reach**, **Tilt elevator**, **Sway ferry**, and all four directional spikes.
The full palettes contain 28 Cave, 29 Alpine and 23 Round Door choices. Paper Theatre remains available on Mobile.
Place each hazard explicitly; selecting a theme does not create a physical
obstacle. Compass bridges and elevators retain their existing sensor, track and
locking rules. Flame warnings and cooling remain nonlethal; the active eruption
is dangerous. All four spike directions retain their authored collision.

Slide reaches show tapered horizontal flow traces and dangerous fall reaches
show fine descending strokes with sparse dust. Their complete thin boundaries
remain visible during play; selecting a reach adds the editor outline. Only
the actual driven slide direction brightens in gold. The transparent artwork
matches the authored gameplay region and does not create a landing surface.

New **Tilt slide reach** components default to **Both** directions. In Details,
choose **Slide direction → Left / Right / Both** and set **Slide speed**. Enter
the reach, centre the tilt, then briefly hold an allowed direction to start.
Keep tilting that way to continue. Neutral or opposite tilt stops the drive and
slows the traveller; centre again before holding the opposite direction to
reverse. Under a low ceiling the traveller stays crouched while slowing to a
stop, then stands when there is room. A slide reach supplies no solid surface;
author its real slopes, ceiling clearance and safe landings separately. Jump
keeps its ordinary press, hold and release behavior.

A legacy version-1 slide keeps its original rightward gesture and **Slide
speed** field. Select that reach and choose **Upgrade slide controls** to add
the direction choice. The upgrade starts with **Right**, preserving its route,
geometry, speed, sensor binding and activation area. It changes only the
selected Working Draft reach and is one Undo action. Import, opening a draft,
browser recovery, Saved Version restoration and theme changes do not upgrade
slides. Existing Saved Versions, published snapshots and official stage slides
retain their original bytes and rules.

An explicitly targeted tilt controls that slide alone. Otherwise overlapping
reaches retain the current owner until exit, then choose the first authored
eligible reach. Changing owners requires a fresh neutral reading; missing,
stale or unavailable input does not prepare a slide. Pause, retry and checkpoint
restoration clear the unfinished gesture. Physical transport and grounded
station priorities remain in effect. Slide reaches use live traversal input and
do not open an isolated station preview.

**Dangerous fall reach** measures downward travel. Exceeding **Fatal drop
distance** while the actual traveller body overlaps the reach can be fatal in
midair, before landing. Safe grounded landings reset the fall; climbing or
confirmed rope protection resets it while protection holds. The painted reach
supplies neither terrain nor a safety floor.

**Cave safety lamp** and **Climbable rock wall** retain their configured behavior.
The lamp lights its configured radius and supplies no support
or damage immunity. Translucent climbing grips show the authored reach; use
W/Up and S/Down in desktop playtest and provide separate terrain for safe
bottom/top landings.

To change map size, choose **Adjust map size** in the map bar, drag an edge or corner, check the proposed dimensions, then choose **Apply** or **Cancel** on the canvas. The map remains unchanged until Apply. Exact columns/rows, boundary coordinates, fit margin and add-space controls are in **Map size → Advanced**, which starts collapsed.

Handles snap to tiles. Focus a handle and use arrow keys for one tile, or Shift + arrow for ten; Enter applies and Escape cancels. In Advanced, **Boundary left/top** use the current map's grid: negative values add space before existing content, positive values crop it. Apply makes the chosen top-left (0, 0), moving all paint, anchors and tracks together. **Add left/right/top/bottom** uses **Add space cells**. **Fit to content** encloses paint and complete structural footprints, plus **Fit margin**. The upper part of an automatic moving Marked Shore may extend beyond the map. **Fit map** only changes the camera.

Preview preserves the current document, selection and camera. It shades added space green and cropped space red, lists structural blockers with selection buttons, and separately counts lost terrain, rear decoration and front decoration cells. The displayed minimum span from the proposed origin includes structural objects; a left/top blocker requires moving that boundary. Resolve blockers before **Apply resize**. Lost paint requires explicit confirmation. **Cancel resize** or Escape restores the committed boundary without adding history or dirtying the draft. Cancelling an unfinished drag restores its earlier preview. One successful Apply is one undo step; Undo restores all cropped paint and original coordinates, and Redo restores the resized document. A preview made before another edit is checked again before Apply.

Maps need at least 16 × 12 cells and share a 16,384-cell / 512 KiB canonical-document budget. Invalid dimensions, unsafe coordinates and over-budget proposals are rejected before allocating replacement layers. If the content plus fit margin exceeds either budget, reduce the margin or adjust the map explicitly. Newly added cells are empty; structural components are never silently cropped or removed.

Select a component and drag its central four-arrow handle to move it together with its entire route and any manual Marked shore. Fixed-size components have the same move handle. Variable-size components also show edge handles; drag an edge to adjust size while fixing the opposite edge. Component corner handles are omitted. Drag numbered track points to change the movement range; Point 1 is the starting board position. Resizing the board retains later track points' map coordinates. One completed drag is one Undo step. Invalid or cancelled changes preserve the current map. Arrow/Shift + arrow, Enter and Escape also work on focused handles. Map boundary editing keeps its corner handles.

**Tilt rail** and **Tilt elevator** use an automatic moving **Marked shore**: board width, board cell plus four cells above (five total). It follows the board, and jumping inside it keeps control. Near the map top only the visible portion is drawn. These components have no manual Shore fields. Opening an available old editable draft adds one undoable upgrade; fixed Saved Versions and published maps keep their original rules until copied into an editable draft.

**Folded wind** now places definition version 2. Its whole rectangular field is the control area, with `activation: null`; the inspector has no separate Shore fields. Move, drag its width/height edges, or copy it and the area stays identical. Horizontal wind uses **Tilt left/right** (`tiltX`), vertical wind uses **Tilt forward/back** (`tiltY`). Changing Direction also changes a tilt binding in one Undo step. Optional `audioLevel` stays bound when changing Direction: sustained sound pushes right horizontally or up vertically.

An old version-1 wind retains its fixed Marked shore and `tiltY`/sound binding. Select it and choose **Upgrade wind controls** to preserve its position, size, maximum force and connections while changing its input area. Undo restores the old field. Opening a draft does not automatically upgrade winds; immutable Saved Versions and published snapshots keep their bytes and hashes.

Enter the full field and adjust the current wind while walking or jumping. Neutral gives zero force. Direction and strength feedback distinguish valid zero, unavailable/stale input and a disabled `enabled` connection. Leaving, pausing, dying or changing windows releases input; reentry needs newly collected values. Wind assists jumping without supplying a floor or changing gravity or collision. Overlapping controls prioritize the actual ridden board, the still-eligible current owner, an explicit selection, moving mechanisms, winds, then ordinary stations. Select another eligible wind to release the old owner before operating the new one. **Inspect mechanism** still requires a safe static ground support.

On Mobile, an explicitly selected Cave or Alpine world action keeps control while its traversal conditions hold, including inside an overlapping wind. Automatically shown world hints yield to an available grounded station. Physical platform riding takes priority throughout.

Other sensor components retain compatible processed channels and manually placed **Marked shore** activation rectangles. Gold areas are visible with the **Marked shores** layer toggle. Select a sensor, choose **Place Marked shore on map**, and click the new top-left tile. The mechanism stays in place; Escape cancels and Undo restores the area. Numeric position and size remain available.

Fixed shores default to **3 × 2 tiles**. **Use standard 3 × 2 size** explicitly resizes a custom area while preserving its bottom edge. Place a fixed area's bottom edge on accessible solid ground. Legacy version 1 ferry/elevator areas remain attached to the deck and do not use this reset. Moving components onto terrain or outside the map is rejected. Column/Row relocates the complete route; editing Point 1 relocates the board start while retaining later track coordinates.

**Tilt rail** and **Sway ferry** use left/right tilt and shows two moorings at each berth.
Cave uses its wooden hull, and Alpine/Round Door use matching wet/snow or
pastoral/volcanic materials. Both transports are
available in every current scene.
**Tilt elevator** uses forward/back tilt and shows vertical guides. Their moving
gold areas are computed automatically. Keep their track points in one direction
along the axis; an overlapping or reversed route is rejected. Row 0 is allowed
for new automatic areas. The inspector explains neutral input before departure.

**Steady light bridge** is temporary support. Its separated light segments and
falling light slivers distinguish it from permanent ground. Hold steady on its
Marked shore to charge it; cross before Bridge duration expires. The materialized
top remains continuous, while the light and underside timer diminish with the
real remaining duration. At expiry the support disappears and a traveller still
on the span falls.

**Prism bridge** keeps one 4–12 by 3 cell footprint for its crossing. The mirror
and receiver stand just outside the span on opposite banks;
provide level solid shores under both devices. They are visual furniture, not
extra collision platforms. Its bottom-row deck outline shows the route that
becomes solid after relative phone rotation aligns the light and completes the
hold. Success stays locked. Place the initial activation area on an accessible
shore. New compass bridges still default to north, and old compass target
directions survive import.

**Compass bridge** needs a deliberate heading gesture: while on its Marked
shore, point away from the target briefly, then turn into the chosen cardinal
direction and hold until the two clasps lock. Starting directly on the target
does not prepare the gesture. Keep heading quality sufficient and step clear of
the deck so it can form safely. This preparation is the existing runtime rule
in every supported theme.

**Guiding light colony** uses the selected theme's light and colony artwork. Its
resting origin is the centre of the first authored cell, even when the region is
larger. A sound pulse sends the colony right along Flight to right; its lantern
abdomens and soft illumination follow the real flight. After Light hold expires,
the colony returns. Build a separate safe route: its light supplies neither a
platform nor damage immunity.

Signal connections are configured on the receiving component. Choose a compatible source for each input. Changing an input replaces its prior connection atomically; incompatible types, cycles and fan-out violations are rejected. Deleting a component also removes affected connections; undo restores them.

Copy/Paste buttons and Ctrl/Command + C/V use an **internal workshop clipboard**. After Copy, choose Paste and click the destination's top-left cell. Region copies contain terrain/decorations and only components fully enclosed by the region; group copies contain selected components and their internal signal links. External links are excluded. Tracks and activation areas preserve relative coordinates, so pastes near a boundary can fail. Existing unique start/exit objects cannot be duplicated.

## Try the current draft on this computer

Choose **Play → On this computer** in the workshop header. This opens a playable copy of the
current map, including unsaved edits and any focused property/title value. Add
one traveller start and one exit first; missing or invalid playable content is
reported without opening a broken run. The open account project supplies this
copy; playing it does not save or publish the draft.

Move with **A/D** or **Left/Right**, jump with **Space**, restart with **R**, and
pause with **Escape**. **W/Up** do not jump. **Return to editor** restores the
same map and undo history. Edit the map, then open **On this computer** again to play
that new copy. A restart retries the copy already open.

Use **Sensor controls** for equivalent input. The first slider change, compass
choice, tilt hold or pulse starts that source immediately. **E** focuses the
panel while the stage keeps running. Choose North/East/South/West or a heading
angle on the compass dial; hold a tilt direction with the pointer, Enter or
Space, releasing to return to neutral. Precise values remain available.

Controls default to nearby or actively selected mechanisms. Pin controls,
choose a focus target or expand all; active, held and focused controls stay open
without moving while operated. These display choices do not stop input. Every
responding object is listed, including objects sharing the same source
or channel. Version-2 wind controls address only the current eligible wind;
choose its target before adjusting the source. Each shows its authored location, Marked shore, required action and
runtime feedback. Stand inside a stationary gold Marked shore on solid ground,
or enter a moving platform's gold area. Jumping within that moving area keeps
control. Leaving and returning requires a new control operation for that board;
other objects sharing the source can continue responding.
Hold progress, bridge unfolding, track position and wind input strength mean
different things; an input flag alone never proves activation or calibration.
**Stop** releases one source; **Stop all sensor input** releases every used
source, including aboard tilt, without leaving a held button to re-enable it.

For deliberate inspection, expand **Advanced tools → Inspect mechanism**. This
optional tool pauses the traveller and isolates one mechanism and its linked
response. **Keep result & play** retains a ready result; **Cancel preview**
discards it. Other same-source objects are labelled outside this isolated
preview. Opening Help cancels an unconfirmed preview, pauses and releases held
input. Closing Help keeps the run paused until explicit Resume. Changing
windows pauses the room and clears input too.

For a **Tilt rail** or **Tilt elevator**, enter its moving area and use the shared
tilt controls. Choose Neutral, wait briefly for departure readiness, then hold a
direction. Release returns to Neutral. Left/right moves a rail platform; Tilt forward
moves an elevator up and Tilt back moves it down. Movement/jump keys remain
available. An elevator docks at each track point; hold Neutral briefly before continuing.
Jumping inside the area retains control; leaving it stops that board. Legacy
version 1 snapshots retain their aboard controls and deck-leaving rules.
Pausing or changing windows clears input. These vehicles do not open a station
preview.

The player uses the same Dart movement/collision/mechanism core as Mobile. Its
completion screen shows attempts, deaths and elapsed time. This checks the
authored stage locally; desktop equivalent controls do not exercise phone
hardware. Use **Play → On phone** for a saved revision's phone test and returned
report. **Save draft and create phone playtest** completes both steps in the
panel. Confirm replacement before each fresh request: a hidden Mobile-only
session may still be active. Cancelling sends no creation or revocation request.

Web dev/build generates the browser runtime automatically. First resolve the
existing Mobile packages with `bash scripts/flutter-tool.sh pub get`. The
compiler uses the local pinned SDK, `SWAYBOUND_FLUTTER_SDK`, or Dart on `PATH`.
After editing shared Dart runtime code while Vite is already running, rebuild
with `npm run build:desktop-playtest --workspace @journalocracy/web` and reload.

## Keep a recoverable copy

Changes are written after a short debounce to alternating validated recovery records in localStorage. The status becomes saved only after the storage write succeeds. Storage failure leaves the in-memory map available for JSON export. A corrupt latest record can fall back to the previous valid record.

Workshop tabs serialize recovery writes with a Web Lock and compare record generations. When another tab changes the same draft, this tab stops writing and displays a conflict. Export its version if needed, then reload to open the stored version. There is no automatic merge. If Web Locks or storage are unavailable, the editor explicitly requires JSON export instead of claiming safe autosave. Recovery is not an account backup and browser data clearing can remove it.

Export JSON downloads the current V2 document. Import accepts Web-available V2 only. Paper/V1 and non-Paper maps containing the nine retired Paper-only components are rejected before replacement, preserving selection, history and recovery. The source file is not rewritten. Uploaded input is bounded to 2 MiB to allow pretty-printed JSON; canonical validation still enforces the 512 KiB V2 limit. Invalid or oversized files do not replace the current map.

Authoring checks report missing start/exit or structural issues. A passing document check does **not** prove solvability, mobile runtime support or sensor hardware operation. The full editor → snapshot → mobile run → result flow is a separate implementation milestone.

## Desktop feature review · 14 September 2026

The workshop keeps tools with distinct authoring or sharing responsibilities.
The local UX review focused on duplicated sensor entries and exposing editable
activation geometry, with smaller naming and export fixes. No API or account
model changed.

| Feature | Purpose and decision |
| --- | --- |
| Terrain tools and visual layers | Retained: brush, line, rectangle, fill and erase serve distinct editing gestures; layer controls separate collision from decoration. Gold Marked shores are now a discoverable visibility layer. |
| Inspector and Scene contents | Retained: numeric precision and list selection complement direct canvas editing. Marked shore placement now works directly on the map, has bounded numbers, explicit standard-size reset and undo. |
| Undo/redo, copy/paste, import/export | Retained: reversible edits, regional reuse and portable copies. Export flushes focused fields before reading the document. |
| New sheet versus Create stage | Both retained: New sheet clears the current map as an undoable edit; Create stage creates a separate project. New sheet's tooltip now explains the distinction. |
| Browser recovery versus Save draft | Both retained: local crash recovery and acknowledged account revisions are different states. Existing explicit conflict/retry paths remain. |
| Play here versus Phone playtest & results | Both retained: current unsaved draft on this computer versus a saved immutable phone-test snapshot and returned reports. The latter button now names the phone explicitly. |
| Live sensor controls versus isolated preview | One primary live author panel. The optional paused transaction is collapsed and labelled by its inspection purpose. E focuses live controls; it no longer unexpectedly pauses the game. |
| Vehicle control | Retained in the same panel and shown only on boarding, because a moving vehicle needs hold/release input during play. |
| My stages and archive/restore | Retained: collection, independent project creation and recoverable archival. No deletion or account migration was introduced. |
| Community, Author's desk and Review table | Retained for browsing, publication ownership and independent review. These are distinct from private author testing; no publication or deployment was performed in this review. |

Existing recovery/save, account and publication regressions are included in the
full Web suite. UI tests additionally cover one live sensor panel, optional
preview entry, E focus, input release, canvas shore placement, invalid-boundary
retry, arrow nudging, undo and the moving-area exception. Real browser evidence
is recorded separately from these automated DOM tests.

## Maintenance entry points

| Area | Source |
| --- | --- |
| Shared dimensions, parameters, channels, ports and validation | `packages/contracts/src/catalogue.ts`, `level-v2.ts` |
| Atomic editing/history/clipboard | `apps/web/src/editor/core/editor-model.ts` |
| Recovery encoding and server-save correlation | `apps/web/src/editor/core/recovery.ts`, `save-tracker.ts` |
| Real HTTP/auth boundary and downloaded hash validation | `apps/web/src/projects/api.ts` |
| Account/project lifetime, save conflicts and copy retry | `apps/web/src/projects/remote-draft.ts`, `ProjectEditor.tsx` |
| Session switching, account forms and project list | `apps/web/src/App.tsx`, `account/AuthGate.tsx`, `projects/ProjectLibrary.tsx` |
| Browser recovery lifecycle and cross-tab protection | `apps/web/src/editor/view/browser-draft.ts` |
| Pointer gestures, temporary previews and viewport | `MapCanvas.tsx`, `viewport.ts` in the same view directory |
| Common map drawing and theme artwork | `map-renderer.ts` in the same view directory; `apps/web/src/art/` |
| Web-only availability policy | `apps/web/src/editor/web-availability.ts` |
| Catalogue-driven controls and connections | `Inspector.tsx` in the same view directory |
| Shell, palette, shortcuts and file transfer | `apps/web/src/editor/Workshop.tsx` |
| Desktop player, keyboard lifecycle and game drawing | `apps/web/src/desktop-playtest/` |
| Browser adapter for the shared mobile simulation | `apps/web/desktop-runtime/`, `scripts/build-desktop-playtest.sh` |

Keep new rules in the model/contracts, not in pointer handlers. A completed gesture should submit one transaction. Replace visual assets through the renderer without changing hit testing or collision definitions. Server integration must preserve the local recovery/error paths and use actual ownership/revision transactions.

Desktop playtesting connects through a single document-reader prop; it cannot
write back to the editor. Its modification/removal instructions are in the
[Web README](../apps/web/README.md#local-playtesting).
