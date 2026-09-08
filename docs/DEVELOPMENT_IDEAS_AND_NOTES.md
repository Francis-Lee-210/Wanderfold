# Development Ideas and Notes

## Purpose

This document is a shared space for team members to capture ideas, observations, questions, and possible improvements that arise during development. Keep each note brief, add the date, and include enough context for the team to discuss it later.

Notes recorded here are not automatically part of the agreed first-release scope and do not override the [First Release MVP](FIRST_RELEASE_MVP.md) or [First Release Implementation Guide](FIRST_RELEASE_IMPLEMENTATION_GUIDE.md). If the team adopts an idea, record the decision in the relevant issue or pull request and update the authoritative project documentation where necessary. GitHub Issues remain the source of truth for substantial implementation work; this document is an idea notebook, not a second task board.

## Capturing and sharing ideas

Use this space for unfinished ideas, observations from testing, or improvements that would expand the purpose of the current branch. Shared follow-ups can live below; the member sections remain available for individual notes. Keep existing identifiers stable so other documents and discussions can link to an idea.

Suggested handling:

- Capture the problem, possible benefit, open questions, and a source or related document. An author is not automatically the implementation owner.
- Mark whether an item is an idea, parked for discussion, linked to an issue, or not being pursued. These are note statuses, not GitHub labels, priorities, deadlines, or team approval.
- Share document changes through the normal repository branch/PR workflow. A local edit is not yet shared with the team; after publishing, a link to the entry can be posted in the project Discord discussion.
- If adopted, create or link a GitHub Issue with the agreed scope, acceptance criteria, and owner before substantial implementation. Link back here from the issue, and keep execution status in the issue rather than duplicating it in this file.
- Record decisions and their dates. Retain a short rationale for ideas that are parked or declined instead of silently losing the context.

Suggested note format:

```text
### YYYY-MM-DD — Short title

- Reference ID (for shared follow-ups):
- Status:
- Idea or observation:
- Reason or expected benefit:
- Related area:
- Source or related links:
- Open questions:
- Follow-up or decision:
```

## Shared follow-ups

### IDEA-001 — Extend scenery across wide phone displays

- **Recorded:** 2026-09-06.
- **Status:** Parked for discussion; not implemented or scheduled. No team-wide approval is recorded.
- **Observation:** The movement test room renders the complete 1024x576 world at its original aspect ratio. After the five-row ground and full-display canvas adjustment, wide landscape phones still show black side fill. Extending the canvas to the display edges does not make the fixed-aspect world fill those edges.
- **Possible direction:** Adapt the visible area to the phone's aspect ratio and extend the background/edge treatment into the extra space, while preserving the complete central test layout and the proportions of the player and tiles. Avoid simply stretching the world or zooming until part of the test room is cropped.
- **Expected benefit:** A more continuous edge-to-edge presentation without sacrificing the full-room testing overview.
- **Related area:** Mobile rendering, camera viewport, background and terrain presentation, level boundaries, and SafeArea-based controls.
- **Source:** Feedback during movement testing on 2026-09-06, after local commit `3b85d40`; see the [layout verification](PLAYER_MOVEMENT_VERIFICATION.md#layout-refinement-after-phone-feedback-2026-09-06), [simulator capture](evidence/player-movement-five-row-floor.png), and [movement design](PLAYER_MOVEMENT_DESIGN.md#geometry-and-collision).
- **Open questions:** Is extra scenery decorative only or playable? Decorative terrain must not misleadingly imply walkable space. Playable extension would require an explicit collision/bounds decision and must not silently change the fixed 32x18 level contract. How should different aspect ratios, notches, rounded corners, and system insets affect rendering without moving the touch zones or hiding important content?
- **Current decision:** Leave the movement test version unchanged, including its side fill. Keep this improvement outside the current implementation work. It can be investigated independently of IDEA-002; removing black side fill does not inherently require camera following.
- **Implementation issue / owner:** None assigned.

### IDEA-002 — Partial-world view with a following camera

- **Recorded:** 2026-09-06.
- **Status:** Parked for discussion; not implemented or scheduled. No team-wide approval is recorded.
- **Observation:** A complete-room overview is useful for movement testing, but it limits character size on a phone and competes with the space needed for two-thumb controls.
- **Possible direction:** In a later mobile iteration, show a smaller portion of the world and let the camera follow the player. Consider retaining the full-room overview as a separate debug aid rather than imposing it on normal play.
- **Expected benefit:** Larger, more readable gameplay and framing that can keep the player away from thumb-obscured areas.
- **Related area:** Mobile camera composition and input ergonomics; movement physics should remain independent of the camera.
- **Source:** Discussion following the 2026-09-06 phone playtest; see the [movement design](PLAYER_MOVEMENT_DESIGN.md#deferred-mobile-presentation-improvements).
- **Open questions:** Camera bounds, tracking/dead-zone behaviour, look-ahead, smoothing, thumb-safe framing, and whether a debug overview toggle is actually needed. Validate the eventual design on physical phones; geometric clearance alone does not prove comfortable play.
- **Current decision:** Preserve the complete static view for this test version. Do not add camera following, a runtime camera-mode switch, or new movement behaviour in this branch. Coordinate viewport decisions with IDEA-001 if both ideas are adopted.
- **Implementation issue / owner:** None assigned.

The following member sections are ordered alphabetically by first name.

## Francis

_Add notes here._

## Jaqlin

_Add notes here._

## Maverick

_Add notes here._

## Ryan

_Add notes here._
