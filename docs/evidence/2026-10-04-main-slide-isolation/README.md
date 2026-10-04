# Main integration and official Slide isolation

Integrate main `9e450a3b9f9f095913c1b291a4d2d18e25ae2a48` into PR #142 at
`90862d84a89fe317a963703707d841facd221231`. The owner approved the conflict
resolution and explicitly limited bidirectional Slide to ordinary Workshop
maps. Local recovery branch: `codex/backup-pr142-before-main-20261004`.

## Resolution

- Cavern mechanics: trusted official provenance branches before Workshop
  owner/version processing. Preserve the preceding official gesture, 64-pixel
  sign approach, valid neutral requirement, low-ceiling drive and pause reset.
  Keep ordinary V1 compatibility and V2 bidirectional behavior. Official
  proximity ordering also bypasses Workshop overlap-owner ordering.
- Gouache scene: retain new preview/viewport/target constructor arguments and
  the existing merged asset repaint listener.
- ADR 0004: retain both audio and universal-mechanism/transport amendments,
  then document the owner's explicit official Slide isolation.
- Audit automatic merges: deferred sprite loading retains bounded image
  recovery; Alpine retains the asset listener and separate ordinary painting;
  the generator keeps official V1 defaults and the exact retired-spike filters.

No official map, asset, save format or native sensor/audio configuration is
changed by this resolution. The installed Glowworm stage hash remains
`00d77cef69b1757f721dbd786091b08520045b734e876920280d5acdae324305`.

## Validation recorded before the merge commit

Commands use Flutter `/Users/rione1/flutter` and Node
`/Users/rione1/.nvm/versions/node/v24.20.0/bin` through the repository wrappers.

- `bash scripts/flutter-tool.sh analyze --no-pub`: no issues.
- `bash scripts/flutter-tool.sh test --no-pub --concurrency=2 --reporter expanded test/glowworm/official_slide_isolation_test.dart test/gameplay/directional_slide_test.dart test/glowworm/cave_slide_native_test.dart test/glowworm/terrain_layout_test.dart`: 33 passed before the additional ordering guard.
- `bash scripts/flutter-tool.sh test --no-pub --concurrency=2 --reporter expanded test/glowworm/official_slide_isolation_test.dart test/gameplay/directional_slide_test.dart`: 25 passed with the ordering guard.
- `bash scripts/node-tool.sh node scripts/glowworm/build-level.mjs --check`: exact installed stage identity retained.
- `bash scripts/node-tool.sh bash scripts/build-desktop-playtest.sh --test`: shared runtime and compiled bridge passed.
- `git diff --check`: passed.

Full Mobile and root checks are running against the merged source. Final
results are recorded in the follow-up below before PR delivery. These automated
checks do not establish physical-phone tilt comfort or acoustic behavior.

## Initial combined full runs and audio follow-up

The first integrated Mobile run completed with 1,408 passes, four conditional
skips and two failures in `motion_mechanisms_native_gameplay_test.dart` (prism
V2 and balance). The unchanged file passed all five cases when run separately.
The first root check passed assets/lint/typecheck, 1,316 Web tests, 75 API tests
and 86 contracts tests; the WorkshopNovice palette case exceeded its existing
five-second timeout. No timeouts or assertions were weakened. A serial root
recheck and final Mobile verification are pending; these first runs are not
reported as complete success.

The independent audio change lowers only simultaneous playback during the
existing two quiet seconds, restores volume with a cancellable 400 ms ramp,
and uses twelve fresh restored-music windows before enabling sound actions.
It keeps user/scene gain, playback focus/categories and recorder/haptic settings.

Focused command:
`bash scripts/flutter-tool.sh test --no-pub --concurrency=1 --timeout=30s --reporter expanded test/glowworm/calibration_playback_test.dart test/glowworm/production_capture_test.dart test/alpine/regional_audio_test.dart test/glowworm/background_sound_detection_test.dart`

Result: 22 passed. Tests cover both native platform variants, speaker leakage
above the former calibration cutoff, no actions during restoration, later real
sound, deferred/coalesced checkpoints, pause/scene cancellation, a real stream
gap, muted music, regional gain, focus ownership and the five shipped digital
background envelopes. Test audio/clock substitutes are not phone acceptance.

The owner subsequently requested complete removal of bidirectional Slide,
superseding the isolation-only scope above. That withdrawal and its final
verification will be a separate commit; this record retains the chronology.


## Final scope and evidence

The owner superseded the intermediate isolation plan with complete removal.
Commit `6d1be45` withdraws Slide V2 from Workshop, contracts and both runtimes;
the tested V1 core is restored exactly to `90862d8`. See the
[final integrated verification](../2026-10-04-slide-withdrawal/README.md).
The subsequent main `4f992d4` contains Web layout changes only and merges cleanly.
