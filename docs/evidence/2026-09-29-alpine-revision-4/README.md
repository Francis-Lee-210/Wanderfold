# Alpine Ascent — official mountains and horizontal theme materials

Local revision on `feat/55-mount-cook-ascent-stage-5-2`, based on `dce8f8b`.
User visual/device acceptance remains pending. The official maps, physics and
stage content hash remain unchanged:
`e9c13e3f1974fa2a363503809b8b37c28e038fb4097f563870327e988d5fd455`.

## Changes

- Replace generated polygon mountain flanks with five original, transparent,
  gouache mountain/rock-shoulder masters. Their fixed world-space composition
  belongs to the official stage alone. Lower rock strata overlap at their own
  proportions and continue below the map; they do not stretch into long lines.
- Align painted shoulders with the official landings and crag transitions.
  Keep thin readable walkable lips, one-way collisions and actual bridge gaps.
  Images do not create colliders. Climb holds and safety rope physics are retained.
- Remove automatic mountain composition from both Web authoring and desktop
  rendering. Offer wet-rock and snow horizontal themes, with rock material,
  stone slabs, slopes, bridges/prism bridges, crumbling ledges and lights.
- Replace four vertical examples with two ordinary 64×18 horizontal examples.
  Theme/template changes preserve undo. Old storm/cliff IDs and vertical entities
  remain valid on import and editable; they are no longer new palette choices.
- Export mountain plates only to Mobile. Shared materials and frame definitions
  remain byte-identical across clients. Record the scope amendment in ADR 0004,
  domain terms, both production guides and the playtest handoff.

The built-in `image_gen` tool produced the five new originals. Saved assets,
exact prompts and provenance are in [the production pack](../../../art/alpine-ascent/production/README.md).
The atlas contains 32 masters / 91 frames; Web keeps 27 masters / 82 frames.
The avalanche motion proposal remains separate from production. No Chapter 5
registration, push, PR or merge is included.

## Actual renderer evidence

These captures use the production Flutter painter and real level documents at
selected camera states. They are not browser/device screenshots or performance
measurements. The separate route tests supply normal-physics traversal evidence.

| Official snowline composition | Horizontal snow material example |
| --- | --- |
| ![Snowline](snowline-high.png) | ![Horizontal example](horizontal-snow.png) |

| Protected cliff landing | Higher cliff shoulders |
| --- | --- |
| ![Cliff transfer](cliff-gap.png) | ![Higher shoulders](cliff-third.png) |

[Rainy foothills](foothills-0.png), [rain bridge](foothills-crossing.png),
[dedicated storm slope](storm-resist.png), [second cliff transfer](cliff-second.png),
[horizontal wet-rock example](horizontal-rain.png).

Review covered painted contours, shelf/rock contact, lower-body continuation,
cliff transitions, the snow-slope camera and the ordinary horizontal snapshot.
Initial whole-map-only placement left unsupported shelves; targeted shoulders
were added. A stretched-body experiment was rejected in visual QA and replaced
with overlapping original-proportion rock strata. User aesthetic acceptance is
still required, particularly density/readability and the repeated lower strata.

## Verification

Commands ran from the repository root with these toolchain overrides:

```sh
export SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin
export SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter
```

| Exact command after the overrides | Result |
| --- | --- |
| `bash scripts/node-tool.sh npm run check` | Passed: asset/map/audio checks, lint, types, **185 Web / 8 API / 47 contracts tests**, all builds. [Log](root-check.txt). |
| `bash scripts/node-tool.sh npm run test:desktop-playtest --workspace @journalocracy/web` | **36 runtime checks**, compiled bridge, all four Alpine snapshots passed. [Log](desktop.txt). |
| `bash scripts/flutter-tool.sh analyze --no-pub` | No issues. [Log](analyze.txt). |
| `SWAYBOUND_SENSOR_CAPTURE=/tmp/alpine-r4-final ALPINE_CAPTURE_DIR=/tmp/alpine-r4-final bash scripts/flutter-tool.sh test --no-pub --reporter expanded` | **866 passed**, two intentional skips: existing Web-only check and opt-in avalanche proposal capture. Includes 5-1 regressions. [Result](mobile-test-result.txt). |
| `SWAYBOUND_SENSOR_CAPTURE=/tmp/alpine-r4-final ALPINE_CAPTURE_DIR=/tmp/alpine-r4-final bash scripts/flutter-tool.sh test --no-pub --reporter expanded test/alpine/horizontal_example_test.dart` | Passed after adjusting only the capture position to show the extended folding bridge. Both horizontal examples complete with normal movement, bridge inputs and zero deaths. [Log](horizontal-example.txt). |
| `bash scripts/alpine/build-preview.sh` | Isolated Web inspection app built. [Log](preview.txt). |
| `bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/alpine_main.dart` | Signed profile build passed, **147.7 MB**. [Result](ios.txt). |
| `git diff --check` | Passed. |

Regression coverage includes full official ascent routes, culling continuity,
theme-only snapshots never painting official mountains, material-export bounds,
legacy map preservation through theme change/undo, the curated palette and
horizontal example traversal. Switching themes also clears a previously selected vertical placement tool. Early SDK-cache permission and brace-lint failures
were resolved before these final passes.

## Acceptance boundary

The signed profile app was installed and launched on the previously authorised
iPhone 16 Pro using `xcrun devicectl device install app` and
`xcrun devicectl device process launch`. A subsequent process query confirmed
`Runner.app/Runner` was still running. This is launch evidence, not a device
playthrough or sensor/performance acceptance.

The earlier browser-access denial was not bypassed. Live browser interactions
and Web Canvas performance remain unverified; DOM tests and compiled runtime
checks are separate evidence. Native sensor feel, decode/raster cost and visual
quality need the user's next iPhone pass. Use [the playtest handoff](../../ALPINE_PLAYTEST.md).
