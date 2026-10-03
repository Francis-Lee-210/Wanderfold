# Teammate cameo production pack

Issue [#99](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/99)
now covers production artwork and the Chapter 5-1, 5-3 and 5-4 encounters. The
coordinator confirmed all four designs and authorised this implementation.
The user accepted the iPhone playtest on 2026-10-03 and authorised publication;
independent team review remains required.

## Selected artwork

| Character | Production master | Motion |
| --- | --- | --- |
| RIOne1's masked bear | `masters/bear-v3.png` | Heavy boot walk, same-hand wave, nod/explain |
| jvan809's Ursula | `masters/ursula-v1.png` | Four-legged walk, attentive greeting, loaf/rest |
| Francis-Lee-210's creature | `masters/francis-v2.png` | Long-legged walk, wave, discussion |
| mijia237's Pebble | `masters/pebble-v1.png` | Webbed-foot walk, wing greeting, head/beak discussion |
| Ursula banquet action | `masters/ursula-paw-v2.png` | Eight loafing paw-lift, hold and settle frames |
| Ursula meeting action | `masters/ursula-yarn-v1.png` | Eight watch, reach, tap, retrieve and settle frames with a wool ball |
| Pebble banquet action | `masters/pebble-flight-v2.png` | Eight perch, takeoff, flap and landing frames |

Each original atlas has eight walk frames, two greeting frames and two discussion/rest
frames in reading order. Ordinary idle uses the first quiet pose. Pebble's idle
instead uses the creator's **original uploaded concept**, copied byte-for-byte
from `../mijia237-seagull/approved/pebble-concept-v1.png`; it is not a regeneration.
Ursula's three-quarter concept from
`../jvan809-ursula/concepts/character-concept-v1.png` remains the identity reference
for the tabletop paw-lift and yarn-play animations and the original resting pose.

The laptop table and planning board are new isolated gouache props. The board's
painted heading reads **COMPSCI 734 Project**. Existing feast-table artwork is
reused for the extra banquet table.

## Generation and export

All nine selected generated images used the built-in `image_gen` tool with
`transparent_background: true`, on 2026-10-03 (Pacific/Auckland). Exact prompts
and subsequent targeted corrections are in [prompts/](prompts/). Character
concepts established identity and their existing paint treatment; the cavern
painting established the new props' style. The four original briefs remain the
source for creator intent. This is AI-assisted artwork, not a claim of creator
approval of every generated animation frame or of third-party copyright clearance.
The two private clothing reference photographs are not archived here.

[sources.json](sources.json) records selected sources, hashes, actual references
and prompt hashes. Superseded bear/Francis atlases are excluded from the runtime
bundle; their correction prompts remain attributable. No generated PNG is
repainted, resampled or alpha-keyed by the exporter.

From the repository root, with Python 3 and Pillow available:

```bash
python3 scripts/easter-eggs/build-art.py
python3 scripts/easter-eggs/build-art.py --check
```

This copies the eleven selected images unchanged into
`apps/mobile/assets/art/easter-eggs/`, emits 76 named sprite rectangles and
measured foot/pivot anchors, and verifies their source/prompt hashes. Production
and runtime manifests are identical. The gull's two greeting crops share a
measured divider at x=402, inside the transparent gap, to include its raised
wing without clipping it at the nominal 384-pixel cell boundary.

The two banquet atlases use four columns and two rows. Their initial layouts
were corrected with a second built-in edit to leave transparent gutters. The
landing gull's final two crops meet at x=1184 inside a transparent gap. Measured
torso pivots and virtual extended-foot anchors keep flapping wings and tucked
feet from moving the whole bird between frames. These are manifest coordinates;
the PNG bytes remain untouched. Exact original and correction prompts, reference
hashes and derivation hashes are recorded in `sources.json`.

The banquet loads these extra atlases only with the feast scene. Ursula raises
one forepaw while loafing. Pebble uses its original uploaded image while resting,
then opens its wings, follows a bounded six-second airborne loop, lands on the
same spot and rests. Reduced motion holds both animals still.

Animation selection uses fixed-step game time and travelled distance. Runtime
left-facing poses mirror the original right-facing cutouts. Pausing freezes
game time; reduced motion holds decorative discussion frames. No collision is
derived from painted alpha or animation poses.

The meeting alone loads the yarn atlas. Its eight poses repeat over five seconds,
with a quiet hold between paw movements. Measured cat-body anchors prevent the
ball's movement from shifting the whole sprite; frames 4 and 5 share a crop
divider at x=413 inside their transparent gutter. Pause freezes the room clock,
and reduced motion selects the first pose.

See the [implementation and local review guide](../../../docs/SWAYBOUND_EASTER_EGGS_IMPLEMENTATION.md)
for entry routes, saved-game behaviour, validation and rollback boundaries.
