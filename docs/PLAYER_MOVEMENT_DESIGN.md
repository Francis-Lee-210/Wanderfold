# Player Movement Design

Issue: [#12](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/12)

## Purpose

This slice establishes a responsive Player Movement Controller and replaceable input and presentation adapters. It delivers horizontal movement, gravity, solid collision, grounded detection, one variable-height Ground Jump, Coyote Time, Jump Buffer, and a debug-only movement test room.

The accepted feel is **Responsive**. `Momentum-heavy` and `Floaty/Casual` are retained as future discussion directions, not runtime presets.

## Boundaries

The pure-Dart movement core owns simulation rules. It must not know about Flutter widgets, pointer IDs, keyboard keys, Flame components, sprites, or level-document schemas.

```text
KeyboardInputAdapter ─┐
                     ├─ PlayerInputAggregator ─ PlayerMovementController ─ PlayerKinematicState
TouchInputAdapter ───┘                              │
                                                   └─ SolidCollisionWorld

FlamePlayerComponent: fixed-step lifecycle and rendering adapter
MovementTestRoom: debug-only composition and manual verification harness
```

Jack's separate gesture prototype may later become another producer of Movement Intent. Dash, climb, and gesture recognition are not owned by this slice.

## Input contract

Every adapter emits a `PlayerInputFrame`:

- `horizontal`: normalized from -1 to 1.
- `jumpPressed`: one-frame rising edge.
- `jumpHeld`: true while at least one jump source remains active.
- `jumpReleased`: one-frame falling edge after all jump sources release.

The aggregator resolves any left plus any right to neutral, treats any rising jump edge as pressed, keeps jump held while any source holds it, and emits release only when all jump sources release. Pause, application background/focus loss, restart, player removal, level unload, and disposal clear every active source; resuming requires fresh input.

### Keyboard adapter

- A or Left Arrow: left.
- D or Right Arrow: right.
- Space: jump.
- R: reset the debug test room only.
- W, Up Arrow, S, and Down Arrow have no movement or jump meaning.

### Touch adapter

Touch zones use the whole SafeArea: the left 40% is split into adjacent left/right movement zones and the right 60% is the jump zone. Simple translucent arrows highlight active controls. Debug buttons consume their own pointer events without producing movement or jump.

Pointer roles are assigned on pointer-down and never change. A movement pointer may slide between left and right zones; leaving the movement region produces neutral until it re-enters. Multiple opposite movement pointers produce neutral, and releasing either restores the remaining direction. The first right-side pointer is the sole jump pointer; additional right-side pointers cannot generate another `jumpPressed`. Pointer cancel and focus loss release the relevant intent.

## Simulation

The controller advances at a fixed 1/120 second. The presentation adapter accumulates render delta, processes at most eight simulation steps per frame, and drops excess accumulated time to avoid a catch-up spiral.

Each step performs:

1. Collect input edges.
2. Start the Jump Buffer on `jumpPressed`.
3. Consume a buffered Ground Jump when grounded or within Coyote Time.
4. Apply horizontal acceleration/deceleration, gravity, and velocity to position.
5. Resolve solid collisions along X, then Y.
6. Detect landing, leaving support, and ceiling contact.
7. Decrement grace timers.

The final fixed step covered by a timer is valid; the following step is expired. Coyote Time begins only when walking from support, never after actively jumping. A buffered jump may be consumed on the first fixed step after landing. Tests advance exact step counts and never sleep.

Timers use remaining seconds with negligible floating-point residue clamped to zero. At 120 Hz, a 100 ms coyote window expires after 12 decrements; a 120 ms buffer has 14.4 steps of duration and expires after 15 decrements. A buffered tap that was released before landing produces a short jump when consumed.

## Movement tuning

| Setting | Responsive value |
| --- | ---: |
| Tile size | 32 px |
| Maximum horizontal speed | 192 px/s |
| Ground acceleration | 1600 px/s² |
| Ground deceleration | 2200 px/s² |
| Air acceleration | 900 px/s² |
| Gravity | 1536 px/s² |
| Maximum fall speed | 640 px/s |
| Jump velocity | -544 px/s |
| Jump cut multiplier | 0.45 |
| Coyote Time | 100 ms |
| Jump Buffer | 120 ms |

The full jump rises approximately 96 px (three tiles), with an apex around 0.35 seconds. Releasing jump while rising multiplies upward velocity by 0.45; releasing while falling has no effect.

## Geometry and collision

- Sprite: 32x32 logical pixels, bottom-centre anchor, horizontally flipped for facing only.
- Hitbox: 20x28 logical pixels, independent of artwork.
- World: 32x18 tiles at 32 px, for a 1024x576 logical room.
- Camera: static, contained and letterboxed; never stretch or crop the world. Wider displays use neutral side fill.
- The game canvas covers the full display, including the bottom system inset. Only touch input and UI use SafeArea. On wide landscape phones the contained room reaches the top and bottom display edges; aspect-ratio side fill extends to the physical edges instead of sitting inside a second coloured border.
- Collision: half-open AABBs, X then Y resolution, 0.01 px tolerance, 0.5 px foot-support probe.
- A wall clears horizontal velocity but preserves vertical velocity. A ceiling clears upward velocity but preserves horizontal velocity. Landing clears downward velocity and restores one Ground Jump.
- Only downward foot support counts as grounded. Side and ceiling contacts do not.
- No automatic step-up, corner rounding, ledge grab, slopes, moving platforms, or one-way platforms.

A `playerSpawn(x, y)` cell places the player's feet at `((x + 0.5) * 32, (y + 1) * 32)`.

## Debug movement test room

A debug-only `Open Movement Test Room` action on the foundation screen opens the harness without introducing a router. Returning exits to the foundation screen.

The room contains a continuous floor, a wall, a low ceiling, a short gap with a safe lower floor, a landing point for Jump Buffer testing, a three-tile full-jump marker, and a lower platform for short hops. R resets the harness without an attempts counter. Leaving the room bounds may reset the harness but does not define a production respawn system.

The room's main floor is at row 13 (416 px), with a two-cell gap at columns 12–13 and a continuous catch floor at row 14. Solid ground continues through row 17: five rows in total outside the gap. The short-hop block is at column 7 / row 12, the raised landing platform at columns 17–19 / row 11, the low ceiling at columns 23–26 / row 11, and the wall at column 30 / rows 10–12. Spawn, obstacles, and labels move up three tiles together relative to the original two-row floor; their relative clearances, the 1024x576 room, and movement tuning do not change. The three-tile ruler measures 96 px vertically from the main floor and has no collision. The course is traversable from spawn to the wall with the accepted tuning.

The five-row ground band provides visual space below the playable surface for thumbs. Control glyphs retain their existing horizontal zones and move down 12 logical screen pixels (bottom padding changes from 18 to 6 inside SafeArea). Layout regressions on 844x390 and 812x375 landscape displays with 47 px side / 21 px bottom insets require at least 32 logical screen pixels between the main floor and each glyph's top. This is a geometric clearance check, not a guarantee for every hand size; comfort still needs physical-device feedback.

A toggleable debug HUD shows position, velocity, grounded state, horizontal input, remaining Coyote Time, remaining Jump Buffer, and fixed-step count. The entry and HUD are absent from release builds.

## Placeholder assets

This slice adds only a player image, Solid Platform tile, and test-room background. Runtime code refers to central `GameplayAssets` keys; hitboxes and behaviour never derive from image pixels. Prompts and replacement guidance live in `docs/assets/PLACEHOLDER_ASSETS.md`.

## Verification

Pure-Dart tests cover speed cap, stopping, opposite-input neutrality, Ground Jump and no air jump, full versus short height, exact Coyote Time and Jump Buffer boundaries, active-jump coyote consumption, collision-axis preservation, penetration tolerance, deterministic results across render-delta patterns, clearing held input, and equivalent keyboard/touch intent.

Flame integration tests verify the player adapter against solid tile collision. The debug room provides the final manual check of feel, multi-touch, letterboxing, overlays, reset, and lifecycle clearing.

## Out of scope

One-way platforms, spikes and other hazards, death, formal respawn, goals, attempts, dash, climb, wall jump/slide, slopes, moving platforms, animation systems, audio, haptics, and a formal Tutorial or Basic Level.

## Deferred mobile presentation improvements

Decision recorded on 2026-09-06: keep this movement test version unchanged, with the complete room visible through a static camera, five ground rows, and the current aspect-ratio side fill. Filling the display canvas is not the same as extending the rendered world to remove that side fill.

The shared [Development Ideas and Notes](DEVELOPMENT_IDEAS_AND_NOTES.md) is the canonical place to continue these discussions:

- [IDEA-001 — Extend scenery across wide phone displays](DEVELOPMENT_IDEAS_AND_NOTES.md#idea-001--extend-scenery-across-wide-phone-displays).
- [IDEA-002 — Partial-world view with a following camera](DEVELOPMENT_IDEAS_AND_NOTES.md#idea-002--partial-world-view-with-a-following-camera).

Both are deferred directions, not implemented features or additional acceptance requirements for this branch. Team adoption, ownership, and implementation scope remain to be agreed through the normal GitHub Issue workflow.
