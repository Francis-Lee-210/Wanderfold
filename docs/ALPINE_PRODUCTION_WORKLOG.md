# Alpine Ascent production worklog

**Current revision:** the user's second six-item device feedback is addressed in [revision 2 evidence](evidence/2026-09-29-alpine-revision-2/README.md): attached mountain masses, independent walk cycles, cliff-sourced rockfall, upward storm resistance, the shared 5-1 prism composition with a rock deck, natural climbing holds, and a higher sunrise view with birds. The [first revision](evidence/2026-09-29-alpine-revision-1/README.md), local commit `e7a7b1e`, remains the previous rollback milestone. Both supersede the baseline details below; user acceptance is pending.

## Authority and delivery boundary

2026-09-29: the user approved all current P1 directions and authorised full local implementation on `feat/55-mount-cook-ascent-stage-5-2`. The short ochre parka, diamond hood, gouache mountain environments and official-only camp/sunrise compositions remain the baseline. The playable route gains altitude through real world geometry; lateral crossings are local. Ordinary terrain and mechanisms are reusable through explicit Web editor themes. Existing HUD, paper menus and preferences are retained.

The complete six-region stage is delivered through an **isolated inspection entry**. Do not add 5-2 to Chapter 5 until the user's testing and revisions are complete. This latest instruction supersedes integration timing in the initial Issue #55 body. The user performs physical-device testing. No push, PR or merge was performed.

## Baseline and milestones

- Baseline `a8c7a46`: merged 5-1. Only the alpine P1 package and guide were untracked at kickoff. Issue #55 and its comments were read through the authenticated GitHub API; no remote tracker changes were made.
- Local art milestone **`45b3335` — `feat(art): establish approved alpine production pack`**: selected P1 references and guide, 13 production masters, 47 named frames, reproducible byte-identical exports for both clients, three original synthesised sound beds and provenance. Art/audio export checks passed before this commit.
- The second local milestone, **`c528fba` — `feat(campaign): implement isolated alpine ascent stage`**, contains the initial complete stage/runtime/editor implementation and baseline evidence.

ADR 0001's shared deterministic Dart simulation remains authoritative. [ADR 0004](adr/0004-alpine-ascent-and-reusable-themes.md) records ordinary V2 bounds, explicit themes and the isolated delivery boundary. ADR 0003's large cave-map exception is unchanged.

## Initial delivered implementation (c528fba)

- Six regions: rainy foothills, snowline, camp, upper ascent, protected cliff and summit. Four traversal maps are 32×64; two scenic maps are 32×18. The hashed stage manifest includes the rules version and every region hash.
- Real upward movement and camera following, broken timber crossing, folding/prism bridges, crumbling ledges, rockfall, avalanche, high-fall recovery, a sound-lit torch, sustained-voice blizzard resistance, two climb walls and ten voice-set pitons. The safety rope arrests falls without replacing checkpoints; supported mantles release protection.
- Short sound is routed to climbing or wind before torch ignition. Native capture uses quiet calibration and pauses on device failure; a short breathing grace period is distinct from permission/capture failure. No raw media is saved.
- Camp includes handshake, pouring, handoff, drinking, walking outside and pointing. The 30-second sequence uses composited paired poses and a three-pose walk cycle. The summit has a 48-second cold-to-warm sunrise and lookback, followed by the only whole-stage completion.
- Both scenes support pause and deliberate skip. Before/after scene recovery, content mismatch notices, save failures/retry, background input clearing and separate native inspection saves are implemented. Camp exit retains the final actor position instead of jumping back to its approach mark.
- Four persistent editor themes, bounded component properties, normal history/import/export, undoable vertical examples and shared Dart desktop playtests. Late example responses cannot overwrite intervening edits. Old-theme fallbacks keep new mechanisms visible when the theme changes; existing components/decorations remain usable with fallback art.
- Campaign registration/unlocks, public service allowlists and API publication support are unchanged. Cinematic actors and choreography are excluded from the editor palette.

## Initial verification (c528fba)

All commands below ran from the repository root with these installed toolchain overrides:

```sh
export SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin
export SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter
```

Node 24.20.0, Flutter 3.47.2 and Dart 3.13.2 were used. No dependency or lockfile changes were required.

| Exact command, after the overrides above | Result |
| --- | --- |
| `bash scripts/node-tool.sh npm run check` | Passed: generated paper/alpine art, six region exports, audio, lint, typecheck, **182 Web tests**, **8 API tests**, **47 contract tests**, generated fixture checks and all workspace builds. |
| `bash scripts/node-tool.sh npm run test:desktop-playtest --workspace @journalocracy/web` | Passed: **36 runtime checks**, compiled JS bridge across 21 V2 maps, 19 mechanism stations, two live vehicles, legacy cave cases and all four alpine maps. |
| `bash scripts/flutter-tool.sh analyze --no-pub` | Passed: **No issues found**. |
| `ALPINE_CAPTURE_DIR=/tmp/alpine-qa bash scripts/flutter-tool.sh test --no-pub` | Passed: **859 tests, one skipped**. The skip is the existing Web-only station-entry case in `test/gameplay/mechanism_station_entry_test.dart`; this run uses native Flutter tests. |
| `SWAYBOUND_SENSOR_CAPTURE=/tmp/alpine-qa ALPINE_CAPTURE_DIR=/tmp/alpine-qa bash scripts/flutter-tool.sh test --no-pub test/alpine/scene_capture_test.dart test/alpine/alpine_page_test.dart` | Passed: **three tests**; 15 actual painter captures plus real UI-tree captures at 844×390 and 667×375 with loaded fonts. Includes the final camp exit state. |
| `bash scripts/alpine/build-preview.sh` | Passed: isolated Web inspection build at `apps/mobile/build/alpine-production-web`. |
| `bash scripts/flutter-tool.sh build ios --profile --no-codesign --no-pub --target lib/alpine_main.dart` | Passed: profile `Runner.app`, **104.8 MB**; compilation only, not signing/install/device validation. |
| `git diff --check` | Passed. |

The last full suites include the final voice-routing fix. The subsequent capture-only test addition checks the camp exit composition and passed its focused run. Final Web and iOS builds also contain that voice-routing fix. During development, authored-route tests caught obstructed turning ledges and a missed mantle/exit approach; geometry was corrected and the four routes now pass. Two added DOM assertions were corrected to use the real component label and isolate an unrelated image-load error; the final full suite passes. Earlier failing commands are not counted as final passes.

Logs, actual runtime images and route measurements are saved in [the evidence directory](evidence/2026-09-29-alpine/README.md). The stage content hash is `a0815553cf84d715b08c6f54b2507e5b7cd746261d91633f9feb21267c2e44db`.

The route test uses ordinary movement through production physics, including bridge gestures, hazard waits and all ten pitons; it does not teleport through the route. Each traversal map gains 1,728 world pixels. Synthetic ideal traversal took approximately 26.3 / 26.1 / 28.3 / 24.7 seconds, excluding the 30-second camp and 48-second sunrise. These are lower-bound automation timings, **not human first-play difficulty or duration evidence**.

## Visual review and remaining acceptance

Painter images were inspected for terrain/character contact, rainy versus snowy props, next-ledge visibility, camp pose ownership and final actor continuity, summit composition, and the shared phone-sized controls. Terrain roots were shortened and tapered to preserve the mountain vista. Camp/summit actor positions and scale were aligned with the approved scenic plates. These captures come from the actual production painter; selected camera/scene states are staged independently of route verification.

The user still needs to judge aesthetic fidelity, transitions between composited character poses, encounter pacing, native tilt/rotation/voice feel, microphone thresholds, background/lock behaviour, decoded-memory cost and frame time. Native microphone regions mute their own ambience to prevent self-triggering; that mix policy needs device feedback. No iPhone or Android playthrough/performance result is claimed.

Automatic browser approval rejected access to `http://127.0.0.1:8769/` because permission was declined. The assistant did not bypass that decision through another browser or port. Manual browser interaction, browser screenshots, Web Canvas performance and end-to-end editor visual acceptance remain unverified; DOM, compiled runtime and offline painter checks are separate evidence.

Use [the playtest handoff](ALPINE_PLAYTEST.md) for launch commands, controls, region inspection and the short acceptance checklist. The next step is user testing and focused revisions, followed by Chapter 5 integration only after acceptance.
