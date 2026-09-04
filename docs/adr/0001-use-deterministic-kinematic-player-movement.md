---
status: accepted
---

# Use deterministic kinematic player movement

The first playable slice uses a pure-Dart, fixed-step kinematic movement controller with an explicit solid-collision boundary instead of Forge2D. Platformer responsiveness, exact grace-period semantics, and deterministic tests matter more here than general rigid-body simulation; Flame remains the rendering and lifecycle adapter, so input sources and presentation can change without rewriting movement behaviour.

## Consequences

The team owns acceleration, gravity, collision resolution, and timing rules, but can test them without Flutter or Flame. Adding slopes, moving platforms, or rigid-body interactions later requires deliberate extensions rather than relying on a physics engine implicitly.
