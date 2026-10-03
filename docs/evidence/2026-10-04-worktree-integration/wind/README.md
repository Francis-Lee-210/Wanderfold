# Continuous wind integration verification

Final evidence was freshly generated after the completed repository checks and the source recovery. Production source remained unchanged during these final runs.

| Final check | Result | Evidence |
| --- | --- | --- |
| Explicit shared desktop runtime and compiled JavaScript bridge | 50 runtime checks passed; bridge checks passed | [desktop-runtime.txt](desktop-runtime.txt) |
| Chromium and WebKit using the real compiled Dart player | All eight journeys passed | [Browser report](browser/browser-verification.json), [console](browser-check.txt) |
| Capture completeness | 16 screenshots and eight command/response records | [browser/](browser/) |
| Source identity | All seven browser source hashes and the runtime hash match; all 86 archived owned files match | [Source hashes](final-source-hashes.json), [verification.json](verification.json) |

The runtime SHA-256 is `019e217dc9b2f5eb8e4863b163ba9cab213d216f4e6fe32379770f2341befdb1`. Exact commands and working directories are in [verification.json](verification.json); repository-wide Node, Flutter, database and responsive checks are recorded by the [parent evidence](../README.md).

The browser journeys cover horizontal/vertical tilt and sound, neutral force, same-source isolation, walking/jumping inside a field, target changes, pause and blur release. The editor journey checks direction/binding changes, resize, copying, explicit legacy upgrades and Undo/Redo. Both engines assert that the complete Pause card and Resume button stay visible above the fixed footer. Account transport is isolated in memory; editor commands and runtime physics are real.

Representative screenshots: [Chromium airborne tilt](browser/chromium-tiltX-horizontal-airborne.png), [Chromium fully visible Pause card](browser/chromium-tiltX-horizontal-paused.png), [WebKit paused vertical sound](browser/webkit-audioLevel-vertical-paused.png). The final Chromium Pause screenshot was also inspected visually.

## Compatibility decisions

- Version 2 wind uses its full body as the control area. Version 1 documents, fixed snapshots and hashes retain their original behavior. Wind upgrades remain explicit and undoable.
- The Web/API capability profile and native gate add Wind version 2 only to the reviewed Paper pack. Theme unions and retired camera support remain closed.
- The generator preserves the Alpine background interface and legacy fixture source bindings. Existing tracked fixtures, bundled levels and replays remain unchanged; `wind-controls.json` is additive.
- Explicitly selected native Cave/Alpine world actions retain ownership while their traversal conditions hold. Automatic world prompts yield to an available grounded station. Riding a platform takes priority.
- The stage sizes independently of a long sensor sidebar, keeping the Pause card inside the visible player area.

## Recovery provenance

An earlier final evidence directory disappeared together with 302 tracked files; the cause is undetermined. Root restored only missing tracked files from HEAD. This task restored the missing Wind additions to `renderer.test.ts`, whose SHA-256 exactly matches the frozen Wind source (`a4b3c69cfb8b6879a47e17e399d8faddbb31e005d9391ab2db423ff50eb57545`). The 47 surviving tracked modifications matched the Git blob hashes in the saved recovery patch. No production code was altered by recovery.

The earlier final raw logs and screenshots were not reconstructed as original records. The desktop/browser files above are new successful runs after recovery. [recovery-status.json](recovery-status.json) distinguishes observed earlier results from these fresh runs; [mobile-native-recovery-log.txt](mobile-native-recovery-log.txt) is an actually surviving 15-test native rerun. Historical 2026-10-03 evidence remains unchanged.

A complete source archive and a separate final evidence archive with SHA-256 manifests are saved under `/private/tmp/integration-worktree-recovery/`. No physical-device, deployment or real QR/PIN completion is claimed by these local checks.
