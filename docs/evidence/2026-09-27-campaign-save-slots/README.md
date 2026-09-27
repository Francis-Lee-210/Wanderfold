# Campaign backup slot recovery — issue #39

Campaign saves now select the file opposite the last successful snapshot,
independently of the business generation. The remembered slot advances only
after the flushed temporary file is successfully renamed into place. A failed
write retries the same target, preserving the previous usable snapshot.

Reading remembers the physical slot containing the highest valid generation.
This restores the selection after reopening or falling back from a corrupt
copy. A new storage instance reads existing files before its first write;
failed reads cannot reuse stale slot state. Explicit reset clears that state
only after the old directory has been preserved.

Filenames, schema, checksums and the controller's serialized/coalesced updates
remain compatible. No migration or extra pointer file is required. The first
successful save creates one copy; the second establishes the backup.

## Regression reproduction

Before the fix, this new test used the real campaign controller and real
temporary files, with a gate delaying the first save while two further updates
arrived:

```sh
flutter test --no-pub --reporter expanded test/campaign/campaign_storage_test.dart --plain-name 'controller-coalesced revisions keep two recoverable real files'
```

The controller attempted generations `[1, 3]`. The test expected two JSON files
and failed because only `progress-1.json` existed. With the fix, both snapshots
remain. Corrupting the latest file and reopening a fresh controller restores
generation 1, including its completed stage and the next stage's unlock.

## Verification

Commands run from `apps/mobile`:

```sh
dart format lib/campaign/campaign_storage.dart test/campaign/campaign_storage_test.dart test/campaign/campaign_test.dart
flutter test --no-pub --reporter expanded test/campaign/campaign_storage_test.dart test/campaign/campaign_test.dart
flutter analyze --no-pub
flutter test --no-pub --reporter expanded
```

- Focused storage and campaign suite: 28 passed, including 15 new storage tests.
- Analysis: no issues.
- Full Flutter suite: 680 passed, 1 existing skip. The skipped station test
  requires `kIsWeb`; this change adds no skipped tests.
- `git diff --check` from the repository root: passed.

New coverage includes skipped generations 1/3/5; reopening with either physical
slot newest, with or without an explicit read; old parity-based saves; corrupt
copy recovery followed by another write; real temporary-write and rename
failures followed by retries; abandoned temporary files; unreadable and future
formats; a failed reload after earlier success; explicit reset preservation;
and the real controller's coalesced updates.

The failures use non-empty directory obstructions in isolated temporary paths,
so production IO code is exercised without a mocked filesystem or new runtime
injection hooks. No user save files were accessed. These checks run on the host
filesystem; physical-device power-loss behaviour and multiple concurrent
processes are not covered. No UI changed.
