# Campaign cinematics: accepted production build

On 3 October 2026 the user reported that iPhone testing was complete with no
issues, requested removal of the temporary test save, and authorised commit,
push and pull-request creation. This is user-reported acceptance of the installed
production flow; it is not an instrumented performance report or independent
review approval.

Final runtime/artwork checkpoint: `774087b`. Subsequent publication preparation
changes documentation only.

## Accepted result

- Six stories, eight full-page compositions and thirty separately illustrated
  landscape shots, following the accepted irregular comic and gouache directions.
- Full-page preview: 2.6 seconds. Normal entry transition: 0.9 seconds. Landscape
  holds: 24 ordinary shots at 3.6 seconds, five detail shots at 4.8 seconds and the
  final spread at 6 seconds. The last spread still waits for explicit completion.
- Compact title/step badge; all other positions and sizes retained. Pixel
  comparison of 32 before/after captures found changes only inside the title bar.
- Snow White step 3/4 sleeve repair and a single Before 5-1 replay entry in
  Chapter 4. Original first-play triggers, locks and same-run orchard handoff
  remain intact.
- Latest tested iPhone package: normal `lib/main.dart` Profile, 719.0 MB. Build
  and installation succeeded; all 38 bundled PNG hashes and the timing catalogue
  matched the source. Automatic launch was blocked by screen lock, after which
  the user tested the installed app and reported no issues.

## Temporary test save removed

The game was not running when restoration began. Both campaign slots and both
story slots were restored from the verified pre-test backup. A complete device
readback confirmed that all four files match the original SHA-256 hashes exactly.
Only those four files were replaced; settings, workshop data and unrelated
preview saves were not written.

The generated local test profile, its readback copies and its temporary Dart
fixture generator were deleted. The original backup and restoration receipt
remain in the ignored local scratch directory for recovery. No private save,
device-container export or fixture enters the commit or PR. This is a one-time
device cleanup, not a shipped reset, cheat or migration.

## Validation

Commands run from the repository root with Flutter 3.47.2 / Dart 3.13.2 and
Node 24.20.0 / npm 11.19.0:

```bash
export SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter
export SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin
python3 scripts/story-cg/build-art.py --check
python3 scripts/campus-comic/build-art.py --check
python3 scripts/scenic/build-art.py --check
bash scripts/node-tool.sh node scripts/scenic/build-level.mjs --check
bash scripts/flutter-tool.sh analyze --no-pub
bash scripts/flutter-tool.sh test --no-pub --concurrency=4
STORY_CAPTURE_DIR="$PWD/art/story-cg/production/review" bash scripts/flutter-tool.sh test --no-pub test/story/story_widget_test.dart --plain-name 'production artwork and controls'
bash scripts/node-tool.sh npm run check
bash scripts/node-tool.sh bash scripts/build-desktop-playtest.sh --test
bash scripts/flutter-tool.sh build ios --release --no-pub --target lib/main.dart
codesign --verify --deep --strict apps/mobile/build/ios/iphoneos/Runner.app
git diff --check
```

Verified results before publication:

- Story export: 6 stories, 38 byte-identical PNGs and 30 shots. Campus export:
  14 masters / 45 frames. Scenic export: 107 masters / 319 sprites; eleven scenes
  and their campaign identity reproduce unchanged.
- Mobile analysis: no issues. Full suite for the final runtime/assets: 1001
  passed, 3 existing platform/opt-in skips. The last updates after this test run
  are documentation and private-fixture cleanup, not application changes.
- Capture test: 32 actual Flutter widget images at four phone ratios with safe
  insets and 1.5x text. These are rendered test evidence, not iPhone screenshots.
- Desktop: 38 runtime checks plus the compiled JavaScript bridge passed,
  including cavern, Alpine and all seven round-door regions.
- Release build: signed normal-entry app, 709.9 MB; signature verification passed.
  This additional release check was not installed over the user-tested Profile.
- Full root `npm run check`: the retry without concurrent builds passed. Local
  services 7, Web 355, API 11 and contracts 63 tests passed, together with asset
  checks, lint, types and all production builds. The initial timeout is recorded
  below rather than omitted from the evidence.

## Review boundaries

The branch started from main `a49b8d2`. Remote main advanced to `5cec476` while
the feature was being reviewed. Its new README section shared the CG section's
append position, so the CG section was moved earlier. The introduction was also
updated to describe the delivered CGs instead of the obsolete planning-only state.
No merge or rebase was performed. GitHub checks of the proposed combined result
and independent human review remain merge gates.

The first root `npm run check` attempt hit the pre-existing Web dense-boundary
test's five-second timeout while other builds ran; Web reported 354 passed / one
timed out, API 11 passed and contracts 63 passed. Main already contains
`1a1cafc`, which raises that test's timeout to fifteen seconds without changing
its assertions. No Web source or test was modified by this feature.

Android build/launch and instrumented phone latency, frame-time, thermal, process
memory and repeated-replay growth measurements remain unverified. Image-resource
bounds in automated tests are not whole-process memory measurements. Existing
campaign schemas and gameplay identities are unchanged; stories use a separate
versioned sidecar. Source art increases repository and app size. All production
generation prompts and reference/export provenance remain in `art/story-cg/`.
