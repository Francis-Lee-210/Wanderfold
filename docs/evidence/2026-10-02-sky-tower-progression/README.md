# Sky Tower visible movement and downstream progression

Date: 2026-10-02. Issue #91. Scope: the initial Sky Tower repair from the
[scenic refinement specification](../../SWAYBOUND_CHAPTER_5_LEVEL_3_SCENIC_REFINEMENT_SPEC.md).

## Reproduction and change

The reported symptom was walking right briefly, then appearing to walk in place
in either direction, before any **Take a moment** control appeared. A read-only
inspection of the device continuation showed that the run had actually advanced
to a later local checkpoint inside Sky Tower. No device save is included here.

The renderer followed the protagonist horizontally but painted the street and
Sky Tower backgrounds at exactly the viewport width, with no scrolling offset.
Consequently, after the initial approach, both the protagonist and backdrop
stayed at the same screen coordinates despite continued world movement. The
same defect affected Auckland's preceding street composition.

A regression renders two idle frames separated by three seconds of real rightward
movement, with reduced motion enabled to remove decorative animation as a false
positive. Before the repair, the images were byte-identical and the regression
failed. After the repair, both street and tower frames visibly change position.
The existing touch input and collision simulation can traverse the tower; the new
full touch-button regression passed even before the rendering repair.

For these two fixed compositions, the renderer now maps route progress across
the painted terrace or room. The traveller, interaction props and final hill exit
use the same horizontal projection. Their contact baseline remains consistent.
Maps, content hashes, checkpoint schema, movement physics and stage unlock rules
are unchanged, so existing continuations remain compatible.

These are production-painter captures after the repair, not phone screenshots:

![Before walking](tower-before-walk.png)

![After walking right for three seconds and settling](tower-after-walk.png)

## Automated coverage

- Real touch-button presses at a landscape phone viewport traverse Sky Tower,
  play both optional moments to their natural end, reach the hill exit and show
  completion exactly once.
- A valid, normally reached local tower checkpoint is saved and restored through
  campaign storage. Left movement, pause/resume, right movement through the exit,
  persisted 5-3 completion and 5-4 unlocking are exercised together.
- That test then completes all of 5-4 through normal movement and mechanism input,
  obtains the cloak and brush, and reloads the resulting campaign clear. Synthetic
  tilt/rotation/sound substitute for hardware. No 5-4 position overrides, scene
  skips, altered physics or fabricated completion records are used.
- The existing full ten-scene scenic traversal checks Waipoua and Auckland as well
  as the final exit, including boarding/landing and zero deaths. Controller tests
  separately check loading curtains, pause, failed loads, retry and persistence.

The in-memory handoff fixture unlocks prerequisites and selects the tower as its
starting scene. It does not modify the user's device progression. Visual-test
fixture positioning only establishes the before/after comparison; the actual
movement between those captures uses normal input.

## Commands and results

Run from the repository root using Flutter 3.47.2 / Dart 3.13.2:

```bash
export SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter
bash scripts/flutter-tool.sh test --no-pub test/scenic/scenic_page_test.dart --plain-name 'Sky Tower touch travel' --reporter expanded
SCENIC_CAPTURE_DIR="$PWD/.tmp/issue-91/tower-fix/before" bash scripts/flutter-tool.sh test --no-pub test/scenic/scene_capture_test.dart --plain-name 'walking across a composed city view' --reporter expanded
SCENIC_CAPTURE_DIR="$PWD/.tmp/issue-91/tower-fix/after" bash scripts/flutter-tool.sh test --no-pub test/scenic --concurrency=2 --reporter expanded
bash scripts/flutter-tool.sh test --no-pub test/campaign/scenic_handoff_test.dart --reporter expanded
bash scripts/flutter-tool.sh analyze --no-pub
bash scripts/flutter-tool.sh test --no-pub --concurrency=2 --reporter expanded
bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart
codesign --verify --deep --strict apps/mobile/build/ios/iphoneos/Runner.app
git diff --check
```

- Initial touch regression: **1 passed**, before the repair.
- Visual regression on the old renderer: **failed as expected**, because the
  before/after street PNGs were identical. Both scenes pass on the fixed renderer.
- Focused scenic suite: **15 passed**.
- Restored tower → 5-3 completion → full 5-4 → persisted clear: **1 passed**.
- Static analysis: **no issues found**.
- Full mobile suite: **966 passed, 1 existing Web-only test skipped**, exit 0.
- Integrated signed iOS profile build: **passed**, 392.6 MB, Xcode build 33.8 s.
- `codesign --verify --deep --strict`: **passed**.
- Formatting check for the four edited Dart files and `git diff --check`: **passed**.

## Device delivery and remaining acceptance

The signed integrated `lib/main.dart` build was installed over the existing app
on the paired **iPhone 16 Pro** using `xcrun devicectl device install app`, then
launched with `xcrun devicectl device process launch`. Both commands succeeded.
`xcrun devicectl device info processes` confirmed the new application process
was still running afterward.

The bundle identifier is `nz.ac.auckland.cs734.swaybound`. Read-only copies of
both campaign save slots, downloaded with `xcrun devicectl device copy from`
before and after overwrite installation, were **byte-for-byte unchanged**.
The tower continuation is preserved. No save was uploaded, relocated or reset.
Local raw command logs and device results are under `.tmp/issue-91/tower-fix/`;
private save data and signing configuration remain outside Git.

To test, open **Play official levels → Chapter 5 → 5-3 → Continue stage**, then
resume the paused tower continuation. Walk right toward the two optional moments
and the hill exit. Completion unlocks 5-4 through the normal campaign path.

The user's post-fix physical-device playtest remains pending. Automated traversal,
renderer captures and successful installation are distinct from that acceptance.
No additional downstream movement blocker was reproduced in the automated checks.

The broad scenic revision remains pending: shorter routes, new interaction controls,
walking frames, scene choreography, revised scenery and audio. In particular, this
repair preserves the current walking duration and optional-moment behaviour; it
does not claim to complete the new pacing design. Sky Tower's further visual and
interaction refinements await the user's next test feedback.
