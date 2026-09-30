# Chapter 5-3 playtest revision log

Date: 2026-10-01. Branch: `feat/66-hobbiton-mordor-journey-stage-5-3`.

The [approved feedback](SWAYBOUND_CHAPTER_5_LEVEL_3_PLAYTEST_FEEDBACK.md) remains the acceptance checklist. This log distinguishes checked implementation milestones from unfinished work. Local commits are permitted at useful rollback boundaries; no push, pull request or merge is authorized.

## Milestone A: artwork, scene presentation and uninterrupted transitions

The runtime now uses Orren, a warm, long-bearded grey-robed mentor; Brin and Tavi, two original short, curly-haired, barefoot travellers; and a pale mineral-backed cave animal. Their identities, costume details and dialogue are original. The user explicitly retained the literary high-fantasy silhouette and halfling characteristics after rejecting the first redesign. Chapter 5-1/5-2 production atlases were used as style references for the broad, opaque gouache treatment. This is an art direction record, not a legal clearance claim.

Generated source pixels and exact prompts are preserved. Rejected drafts and superseded film-character atlases remain historical production records and are excluded from runtime exports. The volcanic background is retained as a generic gouache volcanic landscape; its legacy master ID remains in provenance. The new village backgrounds have their own original layout and daytime/evening pair.

Implemented in this milestone:

- Profile-only cloaked walking, separate airborne cloak poses, a real chair-seated pose, and a slender pointed artist's paintbrush.
- Scene camera closeups for gifts and thanks; removed the duplicate right-side hero card. The feast hero walks in front of the table after standing.
- Pale cave-animal silhouette for contrast against purple-grey basalt and orange lava, at approximately traveller scale; removed the causeway cameo.
- Obsidian/red-vein bridge art, visible crank linkage, themed stone exits, checkpoint activation contrast and six painted collapse frames.
- Full flame ink fitted into its existing collision bounds without clipping the tip or root. No hazard enlargement is used to conceal the crop defect.
- Internal asset/input transitions freeze simulation using the controller's busy state without changing the player's pause state. Save failures remain visible in play. Explicit pause invalidates an unfinished activation, and background/resume remains paused until the player continues.
- New watermill, sluice, float, barrel and cart art is prepared for the next gameplay milestone; its presence is not evidence that M01/M02 are playable yet.

Checked commands (existing Flutter SDK `/Users/rione1/flutter`, Node 24.20.0):

| Command | Result |
| --- | --- |
| `python3 scripts/round-door/measure-art.py --check` | PASS: 30 byte-identical masters, alpha/anchors and references |
| `npm run check:round-door` | PASS: art, maps/campaign and audio |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze` | PASS: no issues |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/round_door --reporter expanded` | PASS: 13 tests |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub --reporter expanded` | PASS: 891 tests, 1 skipped |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run check` | PASS: all art checks, lint, typecheck, tests and builds; Web 216, API 8, contracts 50 |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter ROUND_DOOR_CAPTURE_DIR=/tmp/round-door-feedback-art bash scripts/flutter-tool.sh test --no-pub test/round_door/scene_capture_test.dart --reporter expanded` | PASS; rerun after final camera/checkpoint presentation adjustment |
| `git diff --check` | PASS |

The new lifecycle regression holds an internal transition open, verifies no pause panel, verifies a visible failed-save message, pauses during that transition, then checks that background/resume cannot implicitly continue gameplay. Captures use the real game painter; capture fixtures select a scene time and are separate from normal-input traversal tests. Device acceptance remains pending.

## Remaining implementation

M01–M08 and the reorganized route, cooperative passage, faster pursuit, visible echo detour, far-bank reverse bridge operation, safe post-closure save/thanks state, updated guide, complete route regression, preview build and iPhone installation are still required. The first art milestone does not claim these are finished.
