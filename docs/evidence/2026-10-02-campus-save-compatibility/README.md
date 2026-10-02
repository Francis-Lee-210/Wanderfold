# Campus branch: preserve known v3 journey saves

Historical record for the pre-integration campus branch. The subsequent
[official integration](../2026-10-02-campus-official-integration/README.md)
retains main's complete schema-v3 reader/writer and v1/v2 migration, including
validated legacy access to the renumbered 5-4. The temporary v2 writer described
below is superseded. Absent-stage preservation and unknown-future protection
remain covered by synthetic regression tests; private device copies were not
read again during integration.

The reported error appeared immediately after updating the app and opening
**Play official levels**. Read-only device inspection identified two intact
schema-v3 save slots. This campus branch understood v2, so its future-version
guard correctly refused to load or overwrite them. This was a compatibility
failure, not evidence of corrupted checkpoints.

The reader now supports the known v3 envelope from the local NZ scenic branch,
including `legacyRoundDoorAccess` and bounded `scenicFurthest` section progress.
Existing v3 saves remain v3 on every mutation; new/v2 journeys retain the v2
format. Unknown future versions still block reads and writes. A stage absent
from this build retains its continuation without appearing in the playable
library. Explicitly retired tutorial IDs retain their existing retirement
behaviour. Chapter order, QR scanning, gameplay, and unlock rules are unchanged.

## Validation

Commands ran from the repository root with
`SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter`.

| Command | Result |
| --- | --- |
| `bash scripts/flutter-tool.sh test --no-pub test/campaign/progress_v3_compatibility_test.dart test/campaign/campus_colour_retirement_test.dart test/campaign/checkpoint_resume_test.dart` with `SWAYBOUND_PROGRESS_DIAGNOSTIC=/tmp/swaybound-progress-diagnostic` | 26 passed. Both private diagnostic copies loaded through the campaign controller and re-encoded to exactly the original JSON, including every completion and continuation. |
| `bash scripts/flutter-tool.sh analyze --no-pub` | No issues. |
| `bash scripts/flutter-tool.sh test --no-pub` | 930 passed, 3 skipped (two existing skips and the opt-in private diagnostic). |
| `SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin bash scripts/node-tool.sh bash scripts/build-desktop-playtest.sh --test` | 38 Dart runtime checks passed; compiled bridge passed 20 V2 maps, 17 mechanism stations, 2 vehicles, cavern, Alpine and seven round-door maps. |

Synthetic fixtures cover v3 file read/write, subsequent enter/save/complete,
both legacy-flag values, merging v2/v3 sessions, absent-stage preservation,
malformed fields, and unknown-v4 read/write protection. The opt-in diagnostic
reads temporary copies only; no device save data is committed. No phone save
was deleted, reset, seeded, or rewritten for diagnosis. A new native build and
user testing remain separate from these automated results.
