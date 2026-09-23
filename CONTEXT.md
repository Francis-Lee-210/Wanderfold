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
