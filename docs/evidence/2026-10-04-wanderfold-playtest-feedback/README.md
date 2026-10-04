# Wanderfold owner playtest feedback — 4 October 2026

This record implements the owner's nine-point iPhone review under Issue #117 on
`feat/117-wanderfold-mobile-ui`. It continues the delivered `d7bb06b` build.
No push, pull request or merge is authorized. Automated checks and installation
are separate from owner acceptance of music, haptic comfort and phone play.

## Delivered behaviour

| Owner item | Implementation and evidence |
| --- | --- |
| 1. Floating controls | The idle stick fades after 600 ms, and a released stick after 180 ms, with a 550 ms fade. A new eligible touch summons it immediately at that touch. Jump shows an upward arrow; scenic 5-3 retains Interact. Two-pointer ownership and cancellation remain covered. |
| 2. Chapter 5 mechanism cues | Engraved activation medallions match timber, limestone, snow, obsidian or light. A usable locked bridge gets persistent end clasps and a 460 ms settling pulse. No route guide lines are added. Pasture/cave slide zones use wood/stone signs reading `Slide!`. |
| 3. Regional audio | Every one of 28 regions selects a named loop and its own checkpoint melody. Twelve original 24-second soundscapes and 28 original 1.65-second melodies are bundled. Twenty-three existing dedicated tracks/effects, including the accordion/guitar duet, remain byte-identical to `d7bb06b`. Waipoua uses birds/leaf air; quiet cave water preserves six droplets. |
| 4. Haptics | Accepted Jump, landing, successful mechanisms/gates, checkpoint, completion and scenic interaction use platform strength presets. Death uses three heavy impacts at 0/100/230 ms; checkpoints use medium/light at 0/140 ms. Muting, pause, focus loss and disposal cancel pending patterns. |
| 5. HUD readability | Scene names are compact and scale down within the HUD. Warm light or dark ink is selected for the scene, with an opposite-colour outline. Full stage identities remain in Journey and Stage guide. |
| 6. Concise guidance | The running-game strip carries the immediate action or short story beat. The full current instruction and existing traversal steps appear in Take a breath → Stage guide. Longer round-door dialogue is shortened. |
| 7. Death notice | Chapters 1–4 and hazardous Chapter 5 use a centred outlined notice with a 1.6-second fade/read/fade presentation. Respawn physics/timing and recovery are unchanged. Scenic 5-3 stays death-free. |
| 8. Controls layout | Full-viewport painted pasture, larger inline size/opacity panels on wide screens, reachable compact inspectors on short/large-text screens, and a single toolbar when space permits. Back is outlined; adjustment guidance is short. Save/Undo/dirty Back and bounded action dragging remain transactional. |
| 9. Home label | `Play Official Levels` is used consistently in the production Home, tests and current documentation. |

Original audio synthesis source, route ownership, PCM metrics and authorship are
recorded in [the Chapter 5 audio package](../../../art/audio/chapter5/README.md).
Alpine/round-door continuous playback still follows the existing microphone
isolation rule. The new short checkpoint melody is preloaded on the same native
recording route, then seeks/resumes without restarting capture. Its two-second
guard rejects self-output and queued onset tails while preserving motion.
Haptic output has a shorter guard. Injected-player and pure guard tests cover
pause/cancellation, stale sequences, fresh voice and mute behaviour; real
speaker/microphone isolation still requires the owner phone check.

Level geometry, map/stage hashes, collision and movement rules, campaign/story
storage, native application identifiers, dependencies and lockfiles have no
diff against `d7bb06b`. The generated desktop runtime also has no tracked diff.

## Verification

Commands run from the repository root. The installed SDK paths below were
verified locally; other machines should use their documented pinned toolchains.

```sh
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub --concurrency=2
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze --no-pub
SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin bash scripts/node-tool.sh npm run check
SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin bash scripts/node-tool.sh npm run check:chapter-audio
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/gameplay/feedback_test.dart test/glowworm/production_capture_test.dart
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin bash scripts/node-tool.sh bash scripts/build-desktop-playtest.sh --test
```

- Complete Mobile suite: **1038 passed, 3 conditional skips**, exit 0.
- Final analysis: **No issues found**, exit 0.
- Full Node suite: resource checks, lint, typecheck, tests and builds passed;
  **375 Web, 11 API and 63 Contracts tests** passed, plus seven tool checks.
  The new `check:chapter-audio` step was added after the full run and separately
  passed. It is now part of the normal root check chain.
- Audio consistency: **40 new PCM exports, 28 scene/checkpoint routes** verified;
  existing scenic regional loops/effects/duet and quieter cave manifest/seam/
  transient checks passed. Final checkpoint scores have **28 distinct PCM hashes**;
  their named note sequences and timbres are recorded in the manifest. A separate SHA-256 comparison confirmed 23 existing
  dedicated Alpine/scenic/round-door files are unchanged.
- Desktop: **38 runtime checks** and compiled bridge checks passed, including
  20 V2 maps, all mechanism stations, vehicles, cavern, alpine and round-door.
- Final focused controls/capture/feedback run: **23 passed**. Controls screenshot
  run: **5 passed**. Alpine production painter: **1 passed**; cavern painter:
  **8 passed**. The last explicit sign-font refinement passed **14 focused
  painter/feedback cases** after the complete suite. Capture fonts came from the
  selected SDK. No existing test assertion or timeout was relaxed.
- `git diff --check` passed. No level hashes, package lockfiles or dependency
  declarations changed. No physical gameplay result is inferred from these checks.

The final package audit also caught identical checkpoint PCM hidden behind
different filenames. Explicit scene scores replaced the cycling transpositions;
the export check now rejects duplicate checkpoint audio. The final score export
and ten focused feedback/capture tests passed before both native rebuilds. Continuous regional
loops and the native playback lifecycle were unchanged by this correction.

Three initial full-suite failures were corrected before the final passing run:
a checkpoint test used an invalid normalized pulse value; a campaign HUD test
expected the old long title; and completion feedback was restored to its
existing single heavy-impact contract. The feedback fixture and title assertion
were corrected, and both focused and full reruns passed.

## Visual evidence

The following are production painter/widget captures, not physical iPhone
screenshots. The Controls capture was inspected at 844×390 with SafeArea insets;
568×320 at 1× and 2× text remains covered by the compact layout captures.

- [Expanded Controls](../../../art/wanderfold-mobile-ui/verification/controls-844-feedback.png)
- [Short-screen Controls](../../../art/wanderfold-mobile-ui/verification/controls-568-1x.png)
- [Large-text Controls](../../../art/wanderfold-mobile-ui/verification/controls-568-2x.png)
- [Timber bridge locked](./alpine-timber-locked.png)
- [Light bridge locked](./alpine-light-locked.png)
- [Pasture Slide sign](./pasture-slide.png)
- [Cave Slide sign, inspection lighting](./cave-slide.png)

Reproduce the production painter captures with real fonts by setting
`SWAYBOUND_SENSOR_CAPTURE=/tmp/capture` together with `ALPINE_CAPTURE_DIR` and
`GLOWWORM_CAPTURE_DIR` with `test/alpine/scene_capture_test.dart` and
`test/glowworm/gouache_scene_test.dart`. The two Slide sign frames were additionally
rendered with a temporary review harness placing the traveller before the first
slide zone in each current authored region. It changes neither maps nor gameplay.

## Native delivery and rollback

Both final native builds succeeded after the checkpoint-score correction:

```sh
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh build apk --debug --no-pub --target lib/main.dart
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart
codesign --verify --deep --strict --verbose=2 apps/mobile/build/ios/iphoneos/Runner.app
```

Android Debug and signed iOS Profile contain all 40 new audio files with exact
source hashes and 28 unique checkpoint waveforms. The quieter cave export is
also verified in the final bundles. iOS signature verification passed with
access to the system trust service; the restricted sandbox's first verification
could not establish that trust.

The Profile app was installed in place on the owner's **iPhone 16 Pro, iOS 26.6.1
(23G83)** through `xcrun devicectl device install app`. CoreDevice reported a
successful installation of `nz.ac.auckland.cs734.swaybound`. The display name is
**Wanderfold**, version **1.0.0 (1)**. No uninstall, save reset, save edit or
signing-identity change was performed. The first process-launch attempt was
rejected because the phone was locked. After the owner unlocked it, a second
`xcrun devicectl device process launch` succeeded (exit 0).
Installation does not establish successful physical gameplay, speaker isolation,
subjective music quality, haptic comfort or frame pacing.

Local rollback boundaries:

| Checkpoint | Scope |
| --- | --- |
| `d7bb06b` | The previously installed redesign, before this nine-point review. |
| `210dc25` | Idle-stick fade, Jump arrow, expanded Controls and Home capitalization. |
| `07ed778` | Chapter cues, readable HUD/guidance/death text, haptics, regional audio integration, final Controls framing and automated evidence. |
| Final score/delivery commit | Distinct checkpoint note sequences/timbres, duplicate-PCM verification, rebuilt packages and delivery record; see `git log --oneline`. |

Use a targeted `git revert <commit>` or a detached review worktree to inspect an
earlier checkpoint. The last score commit can be reverted independently of the
other gameplay/UI changes; its generator, manifest and WAVs belong together.
For a smaller correction inside `07ed778`, make a focused follow-up commit rather
than discarding that entire feedback pass. Do not hard-reset or delete
campaign/story/preference saves. Keep Issue #117 open for owner device acceptance
and subsequent independent review. No push, pull request or merge occurred.
