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
