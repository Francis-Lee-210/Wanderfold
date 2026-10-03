# Folded wind continuous field control — 2026-10-03

New Folded wind fields use component definition version 2. Players can move and
jump throughout the field while continuously adjusting its force. Both Web and
native gameplay assign sensor input to one eligible control target. Version 1
fields retain their original activation area, input source and trigger behavior.

## Baseline and compatibility

Implementation used the author’s current project at
`/Users/LITC/Documents/COMPSCI 734/3-Assignment/project-implementation-journalocracy`,
starting from commit `0b97535875d23c8edfafd4a604959f9dfbdc9c2d` and the explicitly
selected working-tree baseline on `feat/editor-geometry-moving-shores`. Work is
on `feat/folded-wind-continuous-control`. The chat’s separate Codex worktree was
not used for implementation.

The existing platform, Marked shore and interface changes were preserved. Of
508 initially dirty files, 472 remained byte-identical and 36 received scoped
wind-related changes. Additional wind fixtures, tests and this evidence are
additive. Tracked bundled level/replay assets and existing V2 compatibility
fixtures were unchanged. No commit, push, pull request or merge was performed.

The author approved creation of
[Issue #112](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/112).
The issue is open; this local verification is not a merge or release receipt.

## Result

- New fields save `activation: null`; collision-body overlap determines field
  eligibility independently of platform riding. Field bounds follow movement,
  resize and copy/paste. Horizontal tilt uses `tiltX`; vertical tilt uses `tiltY`.
  Audio remains optional and produces rightward/upward force.
- Changing direction updates its tilt binding in one undoable operation. Audio
  bindings survive that change. The explicit **Upgrade wind control** action
  preserves geometry, strength and connections and supports Undo/Redo. Saved
  Versions and published snapshots are not migrated.
- Valid input continuously controls force; neutral input produces zero force.
  Jumping preserves collection. Exit, pause, death, blur and target changes
  release input. Re-entry requires fresh samples. Signal disabling, maximum
  force, gravity and collision behavior are retained.
- Control priority is ridden platform, still-valid current target, explicitly
  selected eligible target, existing moving mechanism, wind, then ordinary
  station. Distance and entity ID resolve candidates of the same kind. Wind
  uses entity-targeted input and cannot arm another mechanism sharing its source.
- The desktop bridge exposes `eligibleWindIds`, `controlledWindId` and
  `selectWind`. TypeScript, Dart, generated schemas and API runtime support
  wind versions `[1, 2]` with version-specific source validation. No REST route
  was added.
- RunReplay schema 2 records and validates `worldTargets` and restores target
  information during playback. Schema 1, station replays and checkpoints retain
  their parsing behavior; no recording feature was added.
- Web/mobile hints reflect the actual source. Feedback distinguishes direction
  and strength, neutral force, missing input and signal disabling. Paper wind
  marks follow the actual force direction and fade to an outline when stopped.

## Checks performed

Run the project commands below from the implementation repository root. All
completed with exit code 0.

| Command | Result |
| --- | --- |
| `bash scripts/node-tool.sh npm run check` | Full generators, lint, type checks, tests and builds passed. Web: 637 tests; API: 10; contracts: 70; local-service tests: 7. |
| `bash scripts/node-tool.sh npm run test:desktop-playtest --workspace @journalocracy/web` | 50 Dart runtime checks, 21-map parity and compiled JavaScript bridge smoke checks passed. |
| `bash scripts/flutter-tool.sh analyze --no-pub` | No issues found. |
| `bash scripts/flutter-tool.sh test --no-pub` | 1,059 passed, 1 existing skip. The skip is the web-only station-entry case on the native test platform. |
| `bash scripts/node-tool.sh node apps/web/scripts/folded-wind-browser-check.mjs` | 8 Chromium/WebKit journeys using the real compiled Dart runtime passed. |
| `git diff --check` | Clean. |

Unit/runtime checks cover input signs, neutral and invalid/stale samples,
airborne eligibility, field boundary exit/re-entry, pause/death recovery,
overlapping targets, shared sources, selection priority, replay target validation
and legacy behavior. Editor checks cover atomic direction changes, upgrading,
movement/resize, copying and Undo/Redo.

The browser harness uses an isolated account transport fixture and the real
compiled Dart physics/bridge. It drives normal editor and playtest controls,
including simultaneous movement and jumping, target switching, source exclusion,
pause/blur cleanup, direction changes, drag resize, copy/paste and legacy upgrade.
It does not establish live-account persistence or physical sensor quality.

[Browser verification](browser-verification.json) records the runtime/source
hashes and all eight results. Each journey has a `*-commands.json` bridge trace
and airborne/paused screenshots in this directory. The four `.v2.json` fixtures
cover horizontal/vertical tilt and horizontal/vertical audio. The aggregate
[verification record](verification.json) contains check results and log hashes.

## Material atlas

The atlas was refreshed from the frozen implementation source with this pipeline,
run from `Swaybound-Material-Atlas`:

```sh
bash '../project-implementation-journalocracy/scripts/node-tool.sh' node scripts/read-current-source.mjs
python3 scripts/refresh-facts.py
bash '../project-implementation-journalocracy/scripts/node-tool.sh' node scripts/capture-current-version.mjs --fixtures-only
bash '../project-implementation-journalocracy/scripts/node-tool.sh' node scripts/capture-current-version.mjs --capture --source-ready
bash '../project-implementation-journalocracy/scripts/node-tool.sh' node scripts/verify-capture-images.mjs
python3 scripts/build-atlas.py
bash '../project-implementation-journalocracy/scripts/node-tool.sh' node scripts/verify-current-atlas.mjs
```

The verified capture payload was stored in `data/current-renders.json.gz` before
building, using the existing atlas capture workflow. The added image verification
step checks encoded bytes and decoded dimensions instead of relying on metadata.

- All 950 fixtures validate. The 648 base render slots plus 302 constructed
  scenes produce 886 successful captures; all image hashes and dimensions match.
- The remaining 64 renderer errors are the same pre-existing unsupported cases
  as the baseline. Both new and legacy wind previews succeed across all 12 themes.
- Capture reports a stable source snapshot. Build verifies 172 source files,
  47 asset files and all map manifest hashes. It retains 354 deduplicated images.
- `verify-current-atlas.mjs` passes all 8 checks in each of Chromium and WebKit,
  including new/legacy wind explanations, previews and downloadable fixtures.
- Historical archive SHA-256 is unchanged:
  `4e2850e2f5da575092a8ea9e50abcc73a42df35931445c334fe0eb18d386bc1b`.
- Current `index.html` SHA-256:
  `3c79593f7523ed07daea37f9851f001cf6be77726fcc6260461533006299d094`.

See the atlas [build metadata](../../../../Swaybound-Material-Atlas/data/current-build.json)
and [browser evidence](../../../../Swaybound-Material-Atlas/output/playwright/current/verification.json).
The current atlas is served locally at <http://127.0.0.1:8788/>.

## Physical-phone acceptance — pending

A connected iPhone was detected; no current build was installed or operated on
that phone during this verification. Native automated tests and browser slider
input do not establish real motion calibration, microphone quality or background
sensor shutdown. Follow the
[Team Playtest Guide](../../SWAYBOUND_TEAM_PLAYTEST_GUIDE.md) to run the current
native build and enter a fresh playtest made from one of this directory’s fixtures.
Use a separate Working Draft when importing a fixture.

1. Calibrate in a comfortable neutral pose. With the horizontal tilt fixture,
   tilt left/right and return to neutral. Expect left/right wind and then 0%.
2. With the vertical fixture, tilt forward/back. Expect upward/downward force;
   upward force assists jumping. Neutral produces zero force.
3. With both audio fixtures, sustain a sound after microphone calibration.
   Expect continuous rightward/upward force according to the field axis.
4. Walk and jump inside the rectangle while controlling it. Expect collection
   to continue in the air. Leave the rectangle and re-enter. Expect collection
   to stop on exit and new samples to be used on re-entry.
5. Pause, die/respawn, and background the app while controlling the field.
   Expect collection to stop and input to clear. On return from background,
   Continue is required; new capture must not reuse the preceding force.
6. Select a different eligible wind in an overlap. Expect the old capture to
   release first and only the selected target to respond, including when a
   nearby station or platform shares its source.

These six observations remain unverified until performed on a physical phone.
