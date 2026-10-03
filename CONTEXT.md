# Journalocracy Platformer

Journalocracy is a mobile platformer in which player intent is translated into predictable movement through a tile-based world. This glossary establishes the shared language for the first playable movement slice.

## Language

**Movement Intent**:
The player's current horizontal direction and jump lifecycle, independent of the device or control surface that produced it.
_Avoid_: Raw input, controls state

**Ground Jump**:
The single jump available while supported by solid ground, including its short grace period after walking from an edge.
_Avoid_: Normal jump, basic jump

**Coyote Time**:
The brief grace period during which a Ground Jump remains available after the player walks from solid ground.
_Avoid_: Edge forgiveness, late jump

**Jump Buffer**:
The brief period for which a jump press is remembered before a Ground Jump becomes available.
_Avoid_: Queued jump, pre-jump

**Solid Platform**:
Terrain that blocks the player on every side and can support a Ground Jump from its top surface.
_Avoid_: Ground tile, collider tile

## Workshop and sharing

**Working Draft**:
The author's editable map, with a sequence of saved revisions. Archiving a Working Draft keeps it recoverable.
_Avoid_: Published map, live level

**Marked Shore**:
The gold region in which a mechanism accepts the traveller's processed sensor input. Version 2 Tilt rail, Pressure island, Sway ferry and Tilt elevator derive it from the current board: its width matches the board, and its height covers the board cell plus four cells above. Jumping inside this moving region retains control; physical carriage still requires foot support. Fixed version 1 snapshots keep their authored activation rules.
_Avoid_: Physical shore, collision platform, manually sized boarding area for version 2 moving mechanisms

**Full-field Wind Control**:
The input area of a definition-version-2 Folded wind, derived directly from its entire rectangular footprint. A traveller whose collision body overlaps that rectangle can adjust the selected wind while moving or jumping. Horizontal wind binds left/right tilt, vertical wind binds forward/back tilt, and sustained sound can drive rightward or upward wind. It supplies acceleration, not ground or physical carriage. Version-1 winds retain their authored Marked Shore and input rules; author upgrades are explicit and undoable.
_Avoid_: Wind platform, airborne station preview, automatic snapshot migration

**Saved Version**:
The author's named immutable copy of a saved Working Draft, with optional notes. It can retain an unfinished but structurally valid V2 map. Restoring one creates a new Working Draft revision and preserves every Saved Version.
_Avoid_: Autosave history, Approved Version, playable snapshot

**Level Snapshot**:
The fixed content and identity of one saved map revision, used for testing or publication.
_Avoid_: Current draft, latest map

**Publication**:
A stage's permanent community identity, whose selected approved version is offered to players. Author unpublishing and moderator blocking independently stop public access.
_Avoid_: Playtest session, temporary share

**Submission**:
A numbered candidate version containing a Level Snapshot and the author's description and difficulty, frozen for review.
_Avoid_: Mutable release, publish request

**Approved Version**:
A Submission accepted by an independent moderator. Later approvals do not change its original content or version link.
_Avoid_: Current draft, latest revision

**Author Profile**:
The display name and biography the author explicitly chooses for the community, separate from private account contact information.
_Avoid_: Login identity, email profile

**Community Report**:
A signed-in reader's reason for requesting review of a specific Approved Version. Its handling record is visible to moderators and its reporter.
_Avoid_: Completion report, playtest result

## Alpine authoring and traversal

**Theme**:
An explicit presentation preset in a Level Snapshot, paired with its asset pack. It does not create physical hazards or change movement rules by itself.

**Official Mountain Composition**:
The painted mountain masses and world-space art placement belonging to the official Alpine Ascent stage. It is separate from the Theme and is not reconstructed from a custom map's terrain. Ordinary maps may explicitly choose a versioned decorative Modular Mountain Background, independently of their authored terrain, climbing walls and hazards.

**Modular Mountain Background**:
The frozen `mountain-modules-v1` far-background composition for ordinary 32-column Alpine maps. Bottom-anchored modules extend with map height without generating collision or changing official mountain artwork. Its version belongs to the Level Snapshot identity.

**Climb Intent**:
The player's separate up/down request while contacting a Climb Wall. It does not replace horizontal Movement Intent or Ground Jump, and voice does not move the traveller upward.

**Confirmed Piton**:
An authored anchor secured by a fresh short sound while the traveller is within reach on a Climb Wall. The current anchor can arrest a downward fall through a Safety Rope. It becomes saved protection only when a checkpoint captures it.

**Safety Rope**:
The visible connection to the current Confirmed Piton. It limits a downward fall without requiring continuous voice and releases after a distant safe landing. A nearby departure mantle retains the clip for a peak-to-peak jump. It is not an automatic permanent checkpoint.

**Blizzard Resistance**:
The sustained-voice action while grounded on an authored Slope inside a Blizzard region. It counters the authored downhill wind with a short breathing grace. It ends when airborne, on flat ground, climbing a wall or hanging from a Safety Rope. A snow Theme supplies its appearance, not the physical rule.

These additive terms and the official-only camp/sunrise boundary are defined by [ADR 0004](docs/adr/0004-alpine-ascent-and-reusable-themes.md).
