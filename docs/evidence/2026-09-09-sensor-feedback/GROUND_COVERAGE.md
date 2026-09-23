# Extend ground scenery to the lower screen edge

This local rendering correction continues only solid columns that meet the
authored bottom of the map. It covers camera space exposed behind the touch
controls, while preserving empty pit columns, suspended platforms and one-way
ledges. It creates no new collision and does not change movement or jump tuning.

`paper_terrain.dart` owns the reusable drawing operation; `LevelPaperScene`
calls it with the actual viewport. The regression renders Firstlight Quay, Sway
Channel and Windridge Walk at three screen sizes and checks the pixels below
the map, including pit columns.

- [Renderer comparison](terrain-before-after.png): before/after output from the
  production terrain renderer and camera bounds.
- [Simulator ground](simulator-firstlight-ground.png): the existing iPhone 16e
  during the combined local playtest, showing ground behind the controls.

The exact staged source was exported from the index and resolved against the
existing lockfile with `bash scripts/flutter-tool.sh pub get --offline`.

- `bash scripts/flutter-tool.sh test --no-pub test/presentation/paper_terrain_test.dart`
  — **2 passed**; [output](ground-tests.txt).
- `bash scripts/flutter-tool.sh analyze --no-pub` — **no issues found**;
  [output](ground-analyze.txt).

Both checks ran in the exported source snapshot, without the later sensor or
finish-state changes. No runtime source or personal signing settings were
changed while separating this commit.
