# Mobile content cleanup — Issue #114

Base: main `0910d013986c38a8c148d33bd8bea3f93ca92785`.
Branch: `chore/114-mobile-content-cleanup`. The PR records the published commit
identity; the commands below validate the same runtime source and assets.

## Scope and compatibility

- Retired `uncover-lab`, `ambient-lab`, `pressure-lab`, `region-lab` from the
  manifest and bundle. Their original bytes now live only in test fixtures;
  all four reusable components, native sensors and custom-map tests remain.
- Removed the experiment tab/list state, model flag, independent unlock/title
  branches and guide copy. Official metadata rejects laboratory rows and retired
  IDs. Fresh and historical saves expose only the five story chapter tabs.
- Cleared 139 dormant decoration cells in eleven of the fourteen campus maps.
  Required layer arrays remain. Only decoration cells and corresponding hashes
  change; chapter metadata, guide copy and gameplay fields stay exact.
- Eleven changed-map continuations use the existing honest warning/restart path.
  Clears/unlocks survive. Three unchanged tutorial maps and Chapter 5 keep their
  identities. Retired experiment continuations are discarded; historical clears,
  best statistics and `lastStage` survive. Temporarily absent content is preserved.
- A new Folding Crossing example pairs the cleaned hash with the identical
  seven input steps. The old clip and original map stay intact and playable.
- No art pack, font, atlas, component contract, camera-identity compatibility,
  QR/PIN implementation or shared gameplay renderer is removed. The camera
  runtime already rejects retired kinds; shared resources remain required.

Reference audit: all four removed asset files match their retained fixtures byte
for byte. Their manifest registrations and campaign-only UI/model branches are
removed. Desktop/custom-map tests load the fixtures explicitly; no remaining
runtime resource path references the deleted files. Shared camera identities,
QR ownership and component/sensor/presentation dependencies remain required.

## Verification

SDK variables: `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter` and
`SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin`.
Commands below run from the repository root unless stated otherwise.

| Command / scenario | Result |
| --- | --- |
| `bash scripts/flutter-tool.sh analyze --no-pub` | No issues |
| `bash scripts/flutter-tool.sh test --no-pub --concurrency=4 --reporter expanded` | 1,066 passed; 3 existing skips, after dedicated experiment code removal |
| Before/after `bash scripts/flutter-tool.sh test --no-pub --concurrency=1 test/campaign/campus_art_test.dart --reporter expanded`, `SWAYBOUND_CAMPUS_ART_CAPTURE` set | 8 passed per run; 68/68 PNGs have identical RGBA pixels |
| `VITEST_MAX_WORKERS=2 bash scripts/node-tool.sh npm run check` | Passed: Web 375, API 11, Contracts 63; lint/typecheck/build passed |
| `bash scripts/node-tool.sh bash scripts/build-desktop-playtest.sh --test` | 38 core checks passed; compiled bridge passed 16 bundled maps, 4 experiment fixtures, 17 stations, 2 vehicles and Chapter 5 fixtures |
| `python3 scripts/campus-comic/build-art.py --check` | Passed |
| `python3 scripts/easter-eggs/build-art.py --check` | Passed |
| `python3 scripts/story-cg/build-art.py --check` | Passed |
| `python3 scripts/scenic/build-art.py --check`; `node scripts/scenic/build-level.mjs --check` | Passed |
| `node scripts/glowworm/build-art.mjs --check`; `node scripts/glowworm/build-level.mjs --check` | Passed |
| `node scripts/generate-campaign-levels.mjs --check` | Eight generated maps and manifest match |
| From `apps/mobile`: `dart run tool/record_prism_replay.dart --check`; `dart run tool/record_route_replays.dart --check` | Passed; zero-death replay completion and exact regenerated clips |
| `bash scripts/flutter-tool.sh build ios --simulator --debug --no-pub --target lib/main.dart` | Passed |
| `bash scripts/flutter-tool.sh build apk --debug --no-pub --target lib/main.dart` | Passed |
| Inspect both rebuilt bundles and Dart code | 18 story stages and matching manifest; four retired maps and compiled `Device experiments` label absent; new replay present |
| Initial cleanup, fresh iOS 26.5 Simulator: Home → intro CG → journey → Chapter 5 → Firstlight → Pause | Passed before the final dedicated UI/model branch removal; temporary simulator removed. Final source is covered by fresh/legacy navigation tests and both rebuilt packages |
| `git diff --check` | Passed |

The fourteen frozen documents guard every non-decoration field. All fourteen
maps have per-tick input-loss/pause/restart comparisons; eight approved routes
also compare every tick through zero-death completion. Existing full-suite tests
cover native signal processing, menus, checkpoint restore, story saves/CGs,
Chapter 5, custom maps and QR/PIN. No assertion or timeout is relaxed.

Resource contention during concurrent builds caused an existing 30-second
round-door rendering timeout and a later default-worker Web run to time out.
The unchanged rendering test passed isolated (22 seconds). Final suite results
above distinguish these retries from acceptance.

`python3 scripts/glowworm/verify-legacy.py` is a historical, already-stale P0
check: starting main has seven pre-existing hash disagreements and 22 entries
while that script expects 21. Its immutable baseline is preserved; current pack,
map generators and runtime tests provide the applicable checks.

Physical iOS/Android sensors, permissions and full manual campaign traversal
remain unverified. Android launch was not performed; the APK was built and
inspected. No physical phone was installed, reset or edited.

Detailed screenshots, pixel hashes, map identities and logs remain in ignored
`.tmp/mobile-cleanup/`; they are intentionally excluded from repository evidence.
The single representative image below preserves the actual captured pixels:
before on the left, after on the right. These are Flutter widget captures, not
physical-device screenshots.

![Folding Crossing before and after cleanup](folding-crossing-comparison.png)
