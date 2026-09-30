# Alpine Ascent — visual review and validation

Date: 2026-09-29. Reviewer: Codex. User approval is separate from technical validation. The user subsequently selected all current directions on 2026-09-29; see [the decision record](selections/2026-09-29-all-directions.md).

## Visual review

Every generated PNG was inspected before inclusion. The current boards retain the cream diamond hood, ochre alpine outfit and gouache medium. Scene boards, storyboard close views and material sheets intentionally use different framing.

| Board | Review result | Production follow-through |
| --- | --- | --- |
| C01-A/B | Matched costume comparison; B exposes trousers and leg-loop harness. | Validate equipment silhouette and hood at the actual runtime scale. |
| K01 v2 | Bare wet foreground, rainy background, rising terraces; hero changed to B. | Replace composition-scale heights with tested jump/climb intervals. |
| K02 | Torch supplies local warmth; mirror/receiver and physical snowy bridge are readable. | Large vertical gaps need reachable intermediate landings in the real map. |
| N01 | Professional helmet, shell, pack, harness and rope; friendly stylised face. | NPC identity and relative height are selected; retain them when authoring the animation rig. |
| K03 | Cold exterior and warm tent interior; seats, table and kettle are grounded. | Keep cinematic crop separate from navigable camp layout. |
| S01 | Handshake, pouring, single-cup handoff, warming pause, exit and pointing are present. | Final animation must lock prop ownership, hand contacts and doorway traversal; these are key poses only. |
| K04 | Avalanche chute and safe alcove separated from opposing-wind scene. | Add collision-safe boundaries and timed warning; the painting does not validate danger volumes. |
| K05 v2 | Rope now visibly reaches waist harness; climbing equipment is legible. | Detail framing enlarges the traveller relative to broad scenes; rescale to the runtime camera. Anchor/rope must follow animated endpoints. |
| K06/S02 v2 | Predawn-to-sunrise progression and final leftward look back are present. | Thumbnail landscape framing varies; lock camera and terrain geometry for actual animation. |
| T01 | Wet rock and snow-cap treatment share underlying material and join vocabulary. | Not a seamless tile atlas; author exact joins, pivots and collision tops separately. |
| H01 | Timber deck, beam/receiver, cracking shelf and torch states differ visibly. | Repeated geometry is illustrative; derive actual states from one registered production master. |
| H02 v2 | Avalanche warning, active chute and clear exit are distinct; piton/rope and wind poses readable. | Voice-active feedback is not fully specified by the image. Prototype an explicit, restrained readable signal; test hazard timing and visual hierarchy at phone size. |

## Targeted corrections performed

- K01 v2: unify the tiny hero with the selected ochre outfit.
- K05 v2: remove ambiguity in the rope-to-harness connection.
- H02 v2: remove active avalanche snow from the cleared exit panel.
- K06/S02 v2: turn the final hood/shoulders back toward the travelled valley.

Earlier versions remain in the gallery archive and manifest. No image cropping, repainting, compositing or other post-processing was performed outside the built-in image tool.

## Technical checks

Command: `python3 /private/tmp/verify-alpine-concepts.py` (one-off local artifact validator). Result: PASS — 17 PNGs fully decoded with Pillow, 17 hashes matched the original tool outputs, all recorded prompts/references existed, 119 local links resolved, and 25 text files passed whitespace checks. The manifest records dimensions and SHA-256 hashes for every version.

Whitespace validation used `git diff --no-index --check /dev/null <path>` for each new text artifact; exit 1 without diagnostics is expected for a new-file difference. The validator accepted only exit 0/1 with empty diagnostics.

Preview command: `python3 -m http.server 8768 --bind 127.0.0.1 --directory .`. The first sandboxed launch could not bind a socket; the permitted localhost-only retry started successfully. Browser review confirmed the gallery title, all 13 board entries, selected B badge, side-by-side hero layout and section navigation. The local preview was provided for selection and now records the completed selection. This is desktop gallery verification, not a mobile runtime check.

## Runtime evidence boundary

Selection update validation: `python3 /private/tmp/verify-alpine-concepts.py` passed after freezing the baseline — 17 PNGs decoded, 17 original hashes matched, 127 local links resolved and 26 text files passed whitespace checks. `git diff --check` also passed. The refreshed browser visibly showed all 12 selected references and the completed step 2 status. No image bytes changed during selection recording.

No Flutter, Dart, Web application, map or runtime asset was changed. No game tests, microphone tests, device acceptance or full-stage playthrough were run. Concept route silhouettes do not establish reachability or safety; the implementation guide's step 3 checks remain required.
