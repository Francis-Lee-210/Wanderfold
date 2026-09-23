# Swaybound mechanism design preview

The [English design preview](SWAYBOUND_MECHANISM_DESIGN_PREVIEW_EN.html) is a
shared visual reference for creating, claiming and implementing mechanism
issues. It contains seven storyboards for six mechanisms, including the
21 September 2026 fire revision. M12 is outside this preview's scope.

## Open the preview

GitHub's file view shows HTML source rather than the interactive page. Open the
HTML file on GitHub, select **Download raw file**, then open the downloaded file
in a browser. Alternatively, open `docs/SWAYBOUND_MECHANISM_DESIGN_PREVIEW_EN.html`
from a local clone. All illustrations, styles and scripts are embedded; no
server, dependencies or extra asset folder are needed. Select an illustration
to enlarge it; use **Close** or Escape to return. On a small screen, scroll
sideways in the enlarged view.

## Design reference and status

The level labels below come from the Swaybound prototype's campaign, now
imported into this course repository via PR #37. They identify design context,
not confirmation that each proposed interaction has been implemented.
The storyboards show design intent, not proof of implemented sensor behaviour.
A direction selected during the design review still needs a scoped team issue,
implementation, validation and normal pull-request approval.

| Preview anchor | Mechanism | First appearance in the source prototype | Design status |
|---|---|---|---|
| `M01` | Sway Ferry & Twin Berths | 1-2 · Sway Channel | Selected direction; departure details proposed |
| `M02` | Tilt Elevator | 1-3 · Foldlift Walk | Proposed interaction details |
| `M04` | Folding Bridge & Dovetail Catch | 1-4 · Folding Crossing | Selected direction |
| `M05` | Compass Disc Bridge | 2-1 · North Garden | Retained design with clearer feedback |
| `M07` | Paper Mirror & Light Bridge | 2-2 · Prism Observatory | Selected direction |
| `M09-A` | Wake the Paper Bird | 2-3 · Chime Relay | Earlier alternative for comparison |
| `M09-B` | Blow Out the Fire | 2-3 · Chime Relay | Latest selected direction; real-device blowing detection unverified |

M09-A and M09-B are alternatives for the same introductory sound mechanism.
Do not interpret the seven pictures as seven mandatory implementation tasks.
The later brainstormed mechanisms are not part of this design snapshot.

## Turn a design into an issue

Follow [CONTRIBUTING.md](../CONTRIBUTING.md) and the existing GitHub issue
workflow. For each agreed implementation task:

1. Check open issues for the same mechanism before creating another one.
2. Reference this document and the HTML filename plus its anchor, such as
   `SWAYBOUND_MECHANISM_DESIGN_PREVIEW_EN.html#M09-B`. Record the reference commit
   so later artwork updates cannot silently change the agreed scope.
3. Describe the intended player action, visible response and passable end state.
   Separate agreed behaviour from unresolved details; record dependencies on
   sensor input, reusable components, editor support or level integration.
4. Include a goal, scope, out-of-scope work, acceptance criteria, testing
   requirements, priority or milestone, and one primary owner. A member claiming
   the task should become its assignee before starting implementation.
5. Track the issue through **Backlog → Ready → In progress → In review → Done**.
   Link the implementation PR, supply the relevant test and visual evidence, and
   obtain another team member's approval before merge. Keep the issue open until
   the normal delivery workflow is complete.

Useful acceptance criteria should be observable: the first input produces a
visible response; completion is clearly indicated; any required latch or saved
progress behaves as specified; and restart/re-entry behaviour is defined.
For hardware-dependent interactions, distinguish simulated-input checks from
real-device evidence. Agree unresolved thresholds and reset rules in the issue
rather than treating the illustration as a complete technical specification.

## Provenance and verification boundary

This is an AI-assisted English adaptation of the project's round-two Swaybound
review artwork, including the 21 September fire update. The supplied SVG
storyboards are embedded without external image services or added stock assets.
It is a review document, not final production artwork.

The import was checked for valid embedded SVGs, complete internal navigation,
English text, current source-prototype level labels, absence of M12, no external
asset dependencies, and valid JavaScript syntax. Automated browser access to
the local file was blocked by browser security policy, so rendered layout and
click-to-enlarge behaviour have not been verified in this task. Reviewers should
open the downloaded file, confirm all seven illustrations are readable, and
check enlargement and closing before accepting the document.
