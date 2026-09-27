# Official checkpoint continuation — issue #39

## Behaviour and scope

Only local official campaign stages opt into checkpoint continuation. Each stage
keeps its latest reached checkpoint independently. Workshop tests, public runs
and input replays retain their existing lifecycle and reporting rules.

Reaching a checkpoint saves the captured mechanism world and anchor. Pause,
background and explicit exit update cumulative run statistics without replacing
that world with changes made after the checkpoint. **Save and leave** waits for
the app-owned serialized writer. A save failure keeps the current run available
with retry; leaving without saving requires a separate explicit confirmation.
Background writes are best effort: process termination can recover only the last
successful write.

The journey and stage guide show **Continue stage** when a continuation exists.
Restoration starts paused at the marker; Continue resumes play with fresh input.
Mechanism positions, gates, bridge latches, progress, timers and transport docking
state come from that checkpoint. Run ticks, attempts, deaths and input provenance
continue. Returning adds one attempt and no death; time away does not count.
Native sessions, held input, live samples and old sensor sequence numbers are
excluded. A fresh sensor session can supply sequence 1 even if the previous one
had advanced far beyond it.

Confirmed full restart removes the continuation before resetting gameplay.
Completion records and continuation removal share one progress generation. The
single writer drains newer updates after an already-running older write, so a
late write cannot revive a cleared checkpoint. Session-only deletion markers also
protect restart/completion when recovering from an initial failed disk read.

## Compatibility and recovery

Campaign schema v2 adds a bounded map of continuations; v1 loads with all cleared
stages, bests and unlocks retained. Existing slot filenames and the recently fixed
successful-write alternation are retained. The envelope checksum protects both
completion and continuation data. Whole-file damage uses normal slot recovery;
a structurally invalid continuation is isolated from valid completion records.
Each record has an exact map hash and checkpoint format/rules version; the runtime
validates checkpoint indices and mechanism identities/types before restoring.
Changed maps or unsupported continuations produce a notice and start that stage
afresh. Newer campaign envelopes remain protected from older readers that support
this bounded format. Changes to durable simulation semantics require a checkpoint
rules/format version decision rather than silently reinterpreting old state.

Limits: 2 MiB per progress file, 256 completion records, 64 continuations, at most
128 KiB per continuation. There is no cloud sync, cross-process writer or public
leaderboard claim.

## Verification

27 tests added: 18 model/storage/runtime cases and 9 widget cases. Tests cover:

- JSON and actual file close/reopen; v1 compatibility; per-stage isolation.
- Captured world versus later mutations; statistics and fresh sensor sequences.
- Cold restoration at every reached checkpoint on all eight approved complex
  campaign routes, including **4-3 Resonant Isles** and **4-4 Homeward Light**,
  followed by actual grounded completion with no deaths. The driver lets gravity
  settle the restored checkpoint anchor before its next jump.
- Failed writes and retries, a delayed old write racing restart/completion,
  failed-read session merging, invalid records and map changes.
- Automatic checkpoint saves, explicit exit, new controller/screen restoration,
  background pause, restart, completion, guide entry, selector restart, delayed
  writes, repeated actions and explicitly confirmed unsaved exit.
- The actual bundled **Firstlight Quay** in the full journey selector: keyboard
  traversal to the checkpoint, save/exit, resume through its guide, then completion
  through the normal Flame loop with input provenance retained.

Commands run from `apps/mobile`:

```sh
flutter test --no-pub --reporter expanded test/campaign/checkpoint_resume_test.dart test/campaign/campaign_test.dart test/campaign/campaign_storage_test.dart test/gameplay/level_recovery_test.dart
flutter test --no-pub --reporter expanded test/campaign/checkpoint_resume_widget_test.dart test/campaign/campaign_widget_test.dart test/campaign/campaign_layout_test.dart
flutter analyze --no-pub
flutter test --no-pub --reporter expanded
```

The initial runtime pass exposed the traversal driver's assumption that a newly
restored anchor was already grounded; its continuation now settles through normal
simulation steps before jumping. UI checks also caught the save snackbar covering
selector actions after exit; the exit path removes that transient notification.
Native audio is not exercised by these widget fixtures: playback is disabled and
the global audio event subscription uses an empty test stream.

Final results:

- Full Flutter suite: **716 passed, 1 existing skip** (web-only station case).
- Static analysis: **No issues found**.
- Screenshot-enabled checkpoint widget suite: **9 passed**.
- Existing campaign widget/layout suite plus the first eight new widget cases:
  **15 passed**; the later bundled-map case is included in the final full suite.
- `git diff --check`: passed.

Shared engine commands run from the repository root, using the existing Flutter
3.47.2 / Dart 3.13.2 and Node 24.20.0 installations:

```sh
/Users/rione1/flutter/bin/cache/dart-sdk/bin/dart --packages=apps/mobile/.dart_tool/package_config.json apps/web/desktop-runtime/engine_test.dart
/Users/rione1/flutter/bin/cache/dart-sdk/bin/dart compile js -O2 --csp --no-source-maps --packages=apps/mobile/.dart_tool/package_config.json -o apps/web/public/desktop-playtest/runtime.js apps/web/desktop-runtime/main.dart
SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin bash scripts/node-tool.sh node apps/web/desktop-runtime/bridge-smoke.mjs
```

All **34** engine checks passed. JavaScript compilation and bridge checks passed:
**21 V2 maps, 19 mechanism stations, 2 live vehicles**, movement-to-goal, lifecycle
and error boundaries. The generated runtime stays in the repository's existing
ignored output directory. No source was staged through another project or `/tmp`.

## Checkpoint notice UI follow-up

The successful-save snackbar has been replaced with white text centered below
the top gameplay controls, without a background, border or shadow. It fades in
for 300 ms, holds for 2.4 seconds, then fades out for 300 ms, ignoring pointer
input throughout. The sensor hint stays below the notice until its outgoing
fade finishes, including at larger text sizes. New save attempts clear the old
notice, and disposal cancels its timer. Save-failure retry actions remain
available through the existing error and pause UI.

The existing checkpoint widget suite also captures the notice in the actual
bundled stage and in the two layout fixtures:

- [Firstlight Quay, 844 × 390](firstlight-checkpoint-saved.png)
- [Normal text, 844 × 390](official-checkpoint-saved-1.0.png)
- [Large text, 568 × 320](official-checkpoint-saved-1.8.png)

Additional `*-fade-in.png`, `*-fade-out.png` and `*-hidden.png` frames capture
the two transitions and removal using the existing widget test clock.
These are Flutter/Flame widget captures, not physical-device screenshots.

## Screenshots and limits

Generate the actual widget/Flame screenshots directly in this evidence directory,
from `apps/mobile` on this Mac:

```sh
SWAYBOUND_SENSOR_CAPTURE="$PWD/../../docs/evidence/2026-09-27-official-checkpoint-resume" SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter flutter test --no-pub --reporter expanded test/campaign/checkpoint_resume_widget_test.dart
```

`firstlight-checkpoint-*.png` shows the actual bundled map and full campaign
selector at 844 × 390. `official-checkpoint-*.png` uses a small controlled official
map with the same production screens, at 844 × 390 / text scale 1.0 and
568 × 320 / text scale 1.8. Both the top of the restored pause panel and its
scrolled actions are captured. Text, buttons and scroll reachability were checked.

No physical-device process-kill/background-network test, native iOS/Android build
or physical sensor acceptance was performed for this change.
