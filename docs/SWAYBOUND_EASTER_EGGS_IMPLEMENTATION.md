# Chapter 5 teammate Easter eggs

Implementation of [Issue #99](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/99),
on `feat/99-chapter-5-teammate-cameos`, based on main `a49b8d2`.
All four character settings were received before production began. On 2026-10-03,
the user completed the iPhone playtest with no reported problems and authorised
committing, pushing and opening a pull request. Independent team review remains
required; merging and branch deletion are not part of this handoff.

## Play and inspect

Open this worktree in VS Code from Terminal:

```bash
code "/Users/rione1/.codex/worktrees/1650/project-implementation-journalocracy"
```

From the worktree root, run the normal campaign with the configured Flutter SDK:

```bash
cd apps/mobile
flutter pub get
flutter run --target lib/main.dart -d macos
```

Alternatively, use the existing isolated inspection targets. These use separate
preview saves and do not unlock or overwrite normal campaign progress:

```bash
flutter run --target lib/glowworm_main.dart -d macos
flutter run --target lib/scenic_main.dart -d macos
flutter run --target lib/round_door_main.dart -d macos
```

Run one target at a time. Use `flutter devices` and replace `macos` when testing
on a phone. The preview pause menu's region inspector provides quick access;
normal campaign builds do not expose this shortcut.

| Stage | Where to inspect | Expected result |
| --- | --- | --- |
| 5-1 | Enter Glowworm Cavern from the pasture; walk all the way left | Enter the optional project meeting; walk right to return to the cavern spawn |
| 5-3 | Final watermill orchard | Four cameos start at the original four locations, walk left, greet once, and leave; walk to the far right to finish |
| 5-4 | Final return feast | A second table sits left of the traveller's table; Ursula loafs on it, with the other three nearby; the brush gift and final door still work |

The meeting board says **COMPSCI 734 Project** and includes sketches and coloured
notes. A laptop sits on the table. The player may remain indefinitely. Cameos
are decorative and harmless; neither room nor banquet characters block movement.

## Animation and resource ownership

The [production pack](../art/easter-eggs/production/README.md) contains four
12-pose atlases, two new props, selected concepts and exact generation prompts.
Eight unchanged images export into one registered Flutter asset directory with
52 named sprites in the original checkpoint. The playtest revision adds two
eight-frame banquet atlases, making ten images and 68 named sprites. Pebble's
creator-uploaded concept is still used directly for idle;
its SHA-256 remains `3aa8ee9aed2517ef1d29b56dcef25cab57fb0330a7b36830a0d3b05cecfa3987`.
Ursula retains the selected three-quarter resting concept.

The shared painter selects walk frames from travelled distance, greeting frames
from encounter time, and quiet poses from game time. The orchard uses a 120 Hz
procession with a minimum 82-unit gap, two-second greetings and a fully off-screen
left endpoint. During each greeting, the traveller stops completely, remaining
visitors wait, and already-greeted friends continue left. A small "Hi!" bubble
and numbered hint make each turn visible. Only one new greeting starts at a time;
old snapshots with concurrent greetings finish them in order. NPCs depart even
if the player waits; only reaching the right goal
after their departure completes the stage. Reduced motion freezes decorative
discussion poses; pause freezes the simulation and every cameo animation.

Following the first iPhone review, the meeting's cat and gull are 25% larger.
The later review removes the ceiling foreground, stationary colonies and silk
from this room, retaining nine softly wandering light orbs. Ursula plays with a
wool ball using eight authored poses. Seeded smooth paths use
the room clock; they do not reroll on repaint or advance the parked cavern.
The banquet cat has an eight-pose paw lift. The gull takes off, flaps around a
small six-second circuit and lands at its original position within a 14-second
cycle. Both use game time and stay still under reduced motion or pause.

Scenic and round-door controllers load the cameo pack only for the orchard and
feast respectively. Cavern owns its meeting resources for the stage lifetime.
Cameo images decode at no more than 1024 pixels wide in those controllers. The
loader retains each pack's original path, supports selective/deferred decoding,
and releases all owned images on disposal. Existing art is not repainted.

## Saves, progression and input

- Orchard saves include four positions, travelled distances and greeting state
  in an optional `scenicCameos` field. Restoration validates order, spacing,
  bounds and state consistency. Departed visitors do not reappear on backtracking
  or reload. Legacy orchard saves remain readable; saves that had already begun
  dismissing the old visitors restore with those visitors departed.
- A far-right goal touched before the procession finishes remains pending and
  completes after the final exit. This also covers inspected/restored far-edge
  states instead of losing the world's one-time completion event.
- The cavern keeps its ordinary world and checkpoint parked while the optional
  room uses the same `PlayerMovementController`. Room time does not consume lamp
  charge, advance hazards or update campaign completion. Return places the player
  at the original cavern spawn with held movement cleared.
- Saving/leaving during a visit retains the last ordinary checkpoint. Loading,
  Return to checkpoint, and Restart do not trap the player inside the detour.
  The accepted four-region manifest and content hash remain unchanged.
- Entering the meeting releases microphone/tilt requirements through the existing
  capture lifecycle; returning reacquires the cavern configuration and its usual
  calibration hold. Device calibration itself still needs physical testing.
- Banquet changes affect art and framing. The original feast timing, brush gift,
  door, checkpoint and completion logic remain in place. There is no menu feature.

## Local recovery checkpoints

| Commit | Boundary |
| --- | --- |
| `c5ee910` | Earlier design snapshot on the original documentation branch |
| `c362881` | Four design handovers collected on the fresh feature branch |
| `494696f` | Production artwork, manifests, shared loader/painter and asset checks |
| `21d81d8` | 5-3 procession, greeting persistence, completion and campaign handoff |
| `d958219` | 5-4 table, cameo placement and banquet framing |
| `f46663c` | 5-1 optional meeting, return route and sensor/checkpoint tests |
| `b0415aa` | 5-1 larger animals, reused cavern silk/colonies and wandering lights |
| `7bcb836` | 5-3 two-second player stops, queued greetings and readable cues |
| `9ad1976` | 5-4 cat paw-lift and gull flight art, timelines and asset integration |
| `0514edf` | 5-1 yarn-play animation and removal of the extra ceiling/colonies |

The later verification commit contains captures, documentation and lint cleanup.
For a problem in one scene, use a scoped inverse change based on that scene's
commit and retain the shared art plus other scenes. Review the affected paths
before committing the correction; later lint/test changes may need retaining.
Avoid discarding all subsequent work with a hard reset.

```bash
git status --short
git log --oneline -8
git show --stat 21d81d8
git diff 21d81d8^ 21d81d8 -- apps/mobile/lib/gameplay/scenic
```

The user authorised publication after accepting the iPhone build on 2026-10-03.
The issue stays open through the normal team review and delivery workflow.
No merge or branch deletion is part of this publication.

## Verification

See the [dated evidence and reproduction commands](evidence/2026-10-03-teammate-cameos/README.md).
The [iPhone playtest revision](evidence/2026-10-03-cameo-playtest-feedback/README.md)
records the larger meeting animals, held orchard greetings and banquet actions.
The [later meeting revision](evidence/2026-10-03-cameo-yarn/README.md) records the
yarn animation, simplified lighting and temporary pre-cameo phone checkpoints.
The original phone saves were restored and read back with matching hashes before
publication; local temporary test saves were deleted and the original backup kept.
Automated traversal, saved-game validation and real Flutter painter captures
cover all three additions. The user reports successful iPhone testing with no
problems. This is user acceptance, not a measured performance or sensor study;
Android and sustained thermal/frame-time measurements remain unverified.
