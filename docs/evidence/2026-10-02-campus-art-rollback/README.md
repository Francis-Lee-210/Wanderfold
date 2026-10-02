# Selective campus artwork rollback

The user rejected the latest contrast/registration direction as too deliberate
and requested restoring the previous artwork, retaining only the courtyard
sign correction. This supersedes the visual direction in `e3bf64f`.

Restored `CampusAtlas`, all material/mechanism/clock PNGs, every source rectangle
and anchor, and the capture test to their exact bytes at `93e97ba`. The dark
terrain, red mechanisms, extra cyan/magenta character plates and their unused
v2 masters/prompts are removed from the current tree. They remain recoverable
in Git history. The fourteen maps, physics, teaching cues and camera retirement
are unchanged.

Only `courtyard-backdrop-v2.png` remains as a new visual asset. It retains the
Hiwa-matched sign layout: two English lines, then one smaller left-aligned
**Waipapa Taumata Rau** line inside the existing facade band. The independent
[v3 save compatibility fix](../2026-10-02-campus-save-compatibility/README.md)
in `93e97ba` is unchanged.

## Verification

Commands run from the repository root with
`SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter`:

- `python3 scripts/campus-comic/build-art.py --check`: 12 masters / 45 regions,
  original-byte export and provenance/crop checks passed.
- Byte comparison against `git show 93e97ba:<path>`: all exported images except
  courtyard, all crop/anchor data, `CampusAtlas` and its capture test match
  exactly. The runtime manifest differs only in the courtyard file record.
  Campaign/checkpoint compatibility sources are unchanged from `93e97ba`.
- `SWAYBOUND_CAMPUS_ART_CAPTURE=/tmp/campus-sign-only-capture bash scripts/flutter-tool.sh test --no-pub test/campaign/campus_art_test.dart`:
  5 passed; regenerated fourteen entry screens and mechanism state captures.
- `bash scripts/flutter-tool.sh analyze --no-pub`: no issues.
- `bash scripts/flutter-tool.sh test --no-pub`: 930 passed, 3 skipped (two
  existing skips and the opt-in private diagnostic).
- `git diff --check`: passed.

The [current review gallery](../../../art/campus-comic/production/review/index.html)
shows the restored appearance and corrected courtyard sign. Direct courtyard
and clock-bridge captures were visually checked. These are automated Flutter
renders, not phone screenshots. The earlier root `npm run check` and shared
desktop results remain applicable: no shared runtime, Web/API/contracts,
dependencies or toolchain changes were made in this selective visual rollback.

## iPhone

```sh
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh build ios --release --no-pub
xcrun devicectl device install app --device E5D44812-63A6-5ED8-800B-9E7EF1DB6A3C apps/mobile/build/ios/iphoneos/Runner.app --json-output /tmp/campus-sign-only-install.json
xcrun devicectl device process launch --device E5D44812-63A6-5ED8-800B-9E7EF1DB6A3C --terminate-existing nz.ac.auckland.cs734.swaybound --json-output /tmp/campus-sign-only-launch.json
```

Signed Release build passed (Xcode 24.4 s, application 346.8 MB). Every image in
the built bundle matches the pre-change bytes except the retained courtyard v2;
the three rejected material/mechanism/clock v2 files are absent. Installation and
launch succeeded on RIO's iPhone 16 Pro. This was an in-place app update, with no
uninstall or save-reset command. User visual/gameplay acceptance remains pending.
Skills are ignored and untracked; no push, pull request or merge was performed.
