# Scenic presentation polish

Date: 2026-10-02 (Pacific/Auckland). Runtime: `c66cc3a`. Issue #91.

Scope: user feedback items 1 and 3–7. Item 2 is a discussion-only transition proposal in Codex, and the user explicitly deferred item 8. The transition painter, timing, existing artwork and orchard NPC implementation are unchanged. No newly generated image is integrated.

| Change | Evidence |
| --- | --- |
| Foreground plants stay fixed; original kiwi and subtle background motion remain | [Waipoua entry](forest-entry.png). Only the foreground fern travel offset was removed. |
| Empty and occupied sandboards use the same scale and tilt | [Te Paki entry](dunes-entry.png). Both share the existing atlas body reference at 55 logical units. |
| Interaction dots contrast with their respective scenes | [Forest mint](forest-entry.png), [sand deep teal](dunes-entry.png), [geothermal plum](geothermal-entry.png). Paired dark/light outlines preserve contrast across local highlights and shadows. Authored trigger positions remain fixed. |
| Walking frame changes slow down without changing movement | Existing six-pose cycles now advance every 24 rather than 14 units of travel: about 42% fewer frame changes at the same speed. No movement tuning, collision, input or vehicle animation was changed. |
| Telescope/church contact gravel; stones retain proportions | [Telescope](tekapo-moment.png), [church](tekapo-aurora.png). The existing 3:2 texture is repeated at small uniform scale, with mirrored adjoining edges, and prop bases sit slightly into it. Both meteor and aurora sequences remain. |
| Sky Tower immediately adopts first-person framing | [First exterior crossfade frame](tower-first-person-start.png). The traveller is already absent before the exterior painting reaches full opacity. |

The visual suite renders the actual production painter at 874 × 402 and 1194 × 834. A new rendering regression confirms that the actor affects the normal tower view, then that changing its body geometry cannot affect even the first exterior frame. Static captures establish contact and composition; final animation feel remains subject to the user's phone test.

## Verification

Executed from the repository root:

```bash
/Users/rione1/flutter/bin/dart format apps/mobile/lib/gameplay/scenic/scenic_scene.dart
/Users/rione1/flutter/bin/dart format apps/mobile/test/scenic/scenic_first_person_test.dart apps/mobile/test/scenic/scenic_visual_test.dart
SCENIC_CAPTURE_DIR="$PWD/.tmp/issue-91/polish-2/visual" SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/scenic
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze --no-pub
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart
codesign --verify --deep --strict apps/mobile/build/ios/iphoneos/Runner.app
git diff --check
```

Focused suite: 28 passed. Full mobile suite: 980 passed, one existing Web-only skip. Analysis: no issues. The unchanged continuous-journey regression still traverses all eleven scenes and completes exactly once. Direct source comparison confirms that the transition painter, transition timing and orchard NPC block match the preceding runtime.

The signed integrated `lib/main.dart` profile build and signature verification passed. `xcrun devicectl device install app` and `device process launch --terminate-existing` succeeded on the paired iPhone 16 Pro. A subsequent `device info processes` read matched the newly installed executable and launched process. This establishes installation and launch, not physical-device animation acceptance.

Both campaign slots were backed up through `device copy from` before installation and read again after launch. The two pre-/post-install files are byte-identical. No progress reset, teleport or save overwrite was performed. Private save/device outputs remain in the ignored `.tmp/issue-91/polish-2` folder. All changes remain on the local feature branch: no push, PR or merge.
