# Meeting-room playtest revision

This revision follows the next iPhone review for issue #99. The
requested Milford change was subsequently withdrawn; its source and tests remain
identical to `4b613cc`. After testing the installed build, the user reported no
problems and authorised commit, push and PR creation on 2026-10-03. Merge and
branch deletion remain outside this handoff.

## Changes

- The 5-1 meeting removes the added ceiling foreground, stationary glowworm
  colonies and silk threads. The original cavern background and nine wandering
  light orbs remain.
- Ursula plays with a small wool ball using eight generated poses. Her tabletop
  position and the previous 25% scale increase remain. The five-second loop uses
  the room's fixed tick clock; pause and reduced motion freeze it.
- The original Pebble image, 5-3 procession and 5-4 banquet are unchanged.

The [still](meeting-874.png) and [eight-second animation](meeting-yarn.mp4) come
from the real Flutter painter at 874 by 402. They are desktop render evidence,
not physical-device gameplay evidence. Exact image prompts, source hashes and
anchors are in the [production pack](../../../art/easter-eggs/production/README.md).

## Verification

From the repository root:

```bash
python3 scripts/easter-eggs/build-art.py --check
git diff --check
```

Both pass. The export verifies 11 unchanged RGBA images and 76 sprite rectangles.
An isolated `git archive` of `0514edf`, containing only the tracked cameo sources,
runtime pack, exporter and referenced cavern painting, also reproduces the pack.
Four generation-record Markdown files had trailing blank lines removed before
publication; their recorded file hashes were updated without changing the exact
prompt paragraphs or any image bytes.

From `apps/mobile`:

```bash
/Users/rione1/flutter/bin/flutter analyze --no-pub
/Users/rione1/flutter/bin/flutter test --no-pub
```

Analysis reports no issues. The full suite passes **992 tests**, with three
existing conditional skips. The yarn timeline test initially exposed floating
point boundary drift; the final timeline uses integer ticks and passes repeat,
all-pose coverage and reduced-motion checks. Existing painter tests also verify
pause and reduced-motion stability.

Publication recheck: `flutter analyze --no-pub` passes with no issues. Runtime
source has not changed since the 992-test run and successful user playtest.

From the root, with the pinned runtimes:

```bash
SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin \
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter \
bash scripts/node-tool.sh npm run check
```

The first run hit the unchanged Web boundary test's five-second timeout. Running
`npm run test --workspace @journalocracy/web -- src/editor/WorkshopBoundary.test.tsx`
through the same Node wrapper passed all seven tests in 2.21 seconds. Repeating
the complete root check then passed: local-service helpers 7, Web 355, API 11 and
contracts 63, plus generated assets, lint, type checks, compiled desktop bridge
and production builds. No Web test or timeout configuration was changed.

The render capture uses the same existing scene test:

```bash
SWAYBOUND_SENSOR_CAPTURE=/private/tmp/cameo-yarn-stills \
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter \
CAMEO_CAPTURE_DIR=/private/tmp/cameo-yarn-stills \
CAMEO_MEETING_MOTION_DIR=/private/tmp/cameo-yarn-frames \
/Users/rione1/flutter/bin/flutter test --no-pub --timeout 3m \
  test/easter_eggs/scene_capture_test.dart
```

The full app builds with:

```bash
/Users/rione1/flutter/bin/flutter build ios --profile --no-pub --target lib/main.dart
codesign --verify --deep --strict build/ios/iphoneos/Runner.app
```

The profile build and signature check pass. The bundled cameo files match the
current source pack byte for byte. The existing `nz.ac.auckland.cs734.swaybound`
app was updated on the paired iPhone 16 Pro; both original save slots remained
unchanged across installation. The prepared alternate slot was then copied to
the phone and both slots were read back with matching hashes. The user then
completed iPhone testing and reported no problems. This acceptance is separate
from automated tests; no quantified device performance or Android result is claimed.

## PR follow-up: contribution history and CI timeout

The original contribution branch, `docs/99-easter-egg-character-briefs`, is now
an ancestor through merge commit `3f73233`. This retains the original authors,
commit IDs and messages for jvan809 (`9690750`), Francis-Lee-210 (`65b7172`)
and mijia237 (`ce159e4`). All eleven contributed files were already present;
only Ursula's two Markdown files had an added final newline. The merge uses
the `ours` strategy deliberately: its tree ID exactly equals the pre-merge
`0733ee8` tree, so no implemented source, art or documentation was replaced.
The original twelve milestone commits remain available as recovery points.

[CI run 37099588694](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/actions/runs/37099588694/job/111136344741)
on `0733ee8` failed at the same dense-map boundary regression noted above:
`reports a stale preview that exceeds the byte budget after later content edits`
took 7.403 seconds against Vitest's default five-second timeout. The run had
354 passing Web tests and this one timeout, with no assertion failure reported.

That single test now has a bounded 15-second timeout. It still renders the
near-512 KiB fixture and asserts that a later content edit invalidates the
preview, disables Apply and leaves the model unchanged. No test is skipped,
no assertion or byte budget is relaxed, and the global timeout is unchanged.
This is a functional regression check, not a rendering-performance benchmark.

The follow-up validation ran from the root:

```bash
SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin \
bash scripts/node-tool.sh npm run test --workspace @journalocracy/web -- src/editor/WorkshopBoundary.test.tsx

SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin \
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter \
bash scripts/node-tool.sh npm run check

git diff --check
git diff --exit-code 0733ee8 3f73233
git merge-base --is-ancestor 9690750 HEAD
git merge-base --is-ancestor 65b7172 HEAD
git merge-base --is-ancestor ce159e4 HEAD
```

All commands pass. The focused file passes seven tests in 2.19 seconds; the full
root check passes service helpers 7, Web 355, API 11 and contracts 63, plus asset
checks, lint, type checks, the compiled desktop bridge and production builds.
The previous Flutter and iPhone evidence still covers the identical game source
and artwork; neither was rerun for this history/test-only follow-up. The remote
check result for the updated head is recorded on [PR #109](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/pull/109).

### Persistent-runner cache follow-up

[CI run 37100670830](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/actions/runs/37100670830/job/111139406339)
on `1a1cafc` passed all 355 Web tests (the corrected boundary test took 5.054
seconds), the full root check and Mobile analysis. The job then reached its
10-minute execution limit during Mobile tests. GitHub's annotation explicitly
reports the job timeout; this run does not establish a full Mobile test pass.
The separate auth-flow check passed.

Step timings isolate a redundant transfer: Node was already installed in the
runner's tool cache, but setup-node restored an 827,460,486-byte (about 789 MiB)
npm cache archive. Node setup took 4 minutes 21 seconds, whereas `npm ci` took
three seconds. The existing persistent runner already retains npm's local
download cache between jobs.

The workflow now skips both explicit and automatic remote npm caching when
`CI_RUNNER` selects that persistent runner. The automatic switch is necessary
because [setup-node v6](https://github.com/actions/setup-node/blob/v6/action.yml)
otherwise detects the root `packageManager` declaration. GitHub-hosted caching,
the pinned Node/npm versions, lockfile installation, all checks and the
10-minute PR limit remain unchanged. No dependency or application source changes.

```bash
SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin \
bash scripts/node-tool.sh node --test .github/scripts/ci-scope.test.mjs
git diff --check
```

All **54 CI-policy tests** pass, including evaluation of the real workflow
inputs for hosted and persistent runners. All 54 also pass from an isolated
tracked-file snapshot of `.github/` with the pending tracked workflow/test edits
overlaid; no dependencies or local project cache are required. PyYAML parses
the workflow and the timeout expression is verified unchanged. `actionlint`
is unavailable locally, so its validation is not claimed. Live hosted execution
of this cache change remains separate from those local checks.

## Temporary phone saves: restored and removed before publication

The user explicitly requested temporary pre-cameo checkpoints. No app default,
campaign asset, unlock rule or release save logic is changed. The local helper
uses `CampaignProgress`, `LevelCheckpoint`, the actual stage loaders and
`FileCampaignStorage` to validate and write an alternate save slot. It verifies
that the restored runs can enter the meeting, start the first orchard greeting
and trigger the feast.

| Stage | Continue point | Test action |
| --- | --- | --- |
| 5-1 | Glowworm Cavern entrance checkpoint | Walk left into the meeting |
| 5-3 | Orchard entry, before the first greeting | Walk right |
| 5-4 | First feast checkpoint, before the scene | Walk right to the table |

The original phone backup and local restoration receipts are retained under the
ignored worktree directory `.tmp/issue-99/meeting-yarn-test/`. Personal campaign
state is not committed. `campaign-before/` is the original two-slot backup;
`original-sha256.json` records its checksums. It is retained for recovery.

Preparation preserved all 19 cleared records and every unrelated resume. Only
the three listed resumes, their generation and the suggested last stage changed.
The initial device connection failed, then recovered before any save transfer.

At the user's request, both original slot files were restored to the same app
container, copied back and verified byte for byte. This removes temporary
checkpoints even after test gameplay alternated between slots. The prepared
test slot, test read-back, temporary checkpoint fixture and backup of the finished
testing session were deleted locally. `RESTORED.json` and
`TEST-SAVES-DELETED.json` record the verified cleanup in the ignored directory.

The subsequent optional relaunch was blocked by the phone's locked screen;
restoration had already completed and passed read-back verification. The user
can open the installed app normally after unlocking. No app reset or uninstall
was performed, and no temporary-save override ships in source or runtime assets.
