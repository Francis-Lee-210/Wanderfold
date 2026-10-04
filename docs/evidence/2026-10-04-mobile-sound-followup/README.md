# Mobile sound, music, prism, entrance and notice follow-up

Branch: `fix/130-mobile-scene-polish`. Starting commit: `a8cbbcc`.
Local, reversible commits and test-device delivery only; no push, PR or merge.

## Reported behavior and changes

- Chapter 5 quiet calibration could restart after a single knock, or acquire an
  excessive onset threshold from that knock. Retain valid quiet samples across
  a brief transient, cap an isolated peak's contribution relative to sustained
  background, and still require two seconds plus sufficient fresh samples.
  Sustained noise, poor-quality input, missing streams and explicit resets
  retain their rejection/recalibration behavior. Duplicate samples cannot count.
- A clearly separated, strong 50 ms clap can trigger once, including clipping
  after a valid calibration. Moderate peaks still require two fresh windows;
  callback delivery jitter no longer invalidates their known PCM duration.
  Held sounds remain latched until a quiet interval; output/haptic guards and
  cooldowns are preserved. The absolute minimum threshold is unchanged.
- Chapter 5 no longer requests voice-chat echo/noise suppression or automatic
  gain. The game consumes a local energy envelope, not speech. This preserves
  clap energy and avoids iOS voice processing ducking independently played
  music. [Apple's explanation](https://developer.apple.com/videos/play/wwdc2023/10235/)
  and the installed `record_ios 2.1.1` / `record_android 2.1.2` sources informed
  this change. No dependency or native plugin cache was modified.
- Chapter 5 skips unnecessary autocorrelation/pitch extraction. Chapters 1–4
  keep pitch extraction, accept valid silent PCM and retain an established
  baseline after a clipped sound; a clearly louder clipped onset can still
  trigger an energy/pulse mechanism while pitch remains rejected.
  Denied/stopped/poor capture is still separate
  from digital silence; no permission or lifecycle rule was weakened.
- All 29 background files across 30 routes now share the existing Foothills
  reference (-46 integrated LUFS at 100% master volume). Remove First Snow's
  former extra -2 dB trim; preserve source PCM and musical dynamics. Alpine
  keeps the same recording-compatible playback category across all six regions,
  including camp/summit without starting a microphone there. Android audio-focus
  mixing, independent effects volume and mute behavior remain in place.
- Android Chapter 5 now opts into the same bounded asynchronous motion history
  already used by ordinary gameplay. The custom feature factory had omitted
  it, leaving Glowworm Depths' prism perpetually calibrating when gravity/gyro
  arrived ahead of fused attitude. iOS retains ordered dependency sampling.
- Remove exactly Cave Entrance `spikeUp-27` at tile (224, 23), beside its final
  Slide sign. All other entity IDs, terrain, artwork and six rest locations
  remain. Strict migration supports both known preceding stage hashes; only
  removed inert hazard rows are dropped, and remaining state is validated.
- Official Levels' sound recommendation uses an 18 px label, a 24 px headphone
  icon and a 12 px gap. The entire group scales down to fit one line and stays
  at the screen centre with symmetric safe margins, including asymmetric
  camera cutouts. The two-second foreground dwell and cancellation behavior
  are unchanged.

## Regression evidence and limits

Six new sound scenarios failed against the original implementation before their
fixes: transient reset, poisoned threshold, isolated clap, callback jitter,
silent PCM and clipped-sound baseline loss. The Android prism test likewise
failed at `glowworm-cavern/prismBridge-11` before the factory fix; iOS passed.

All eight official prism bridges are exercised through production SensorSession
processing and simulation with Android interleaving and iOS ordered packets:
2-2, 4-2, 4-4, Glowworm Depths, Alpine foothills/snowline/upper, and Round Door
causeway. The tests approach each authored activation region by placing the
traveller on safe support; they are not physical traversal/device acceptance.

Digital leakage tests read the actual cave, depths, First Snow, upper-mountain
and cliff PCM. Three calibrated leakage scales and three entry offsets per
track produce no self-trigger across a full loop, then accept a clear clap.
Those synthetic transfer cases do not prove speaker/microphone isolation on
all hardware. Checkpoint and Echo output guards keep their separate tests.

Mac host JIT microbenchmark, 2,000 identical 50 ms PCM windows after warmup:
623,763 microseconds with pitch versus 35,215 without. This measures only the
extractor on the Mac; it is not Android/iOS frame-time or latency evidence.

The entrance image uses the production painter in inspection lighting so the
removed hazard and surviving sign/passage can be checked. It is not a device
screenshot and does not change normal cave lighting.

![Last Cave Entrance Slide sign without the overlapping spike](entrance-slide-clear.png)

The notice images render the production widget with real fonts: an 844 px
window at normal text size and a 568 px window with 2× text and asymmetric
system insets. They are widget captures, not phone screenshots.

![Compact centred sound recommendation](official-audio-notice.png)
![Small window with large text and a cutout](official-audio-notice-large-text.png)

## Verification

All Flutter commands use `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter`.

- `bash scripts/flutter-tool.sh analyze --no-pub`: no issues.
- `bash scripts/flutter-tool.sh test --no-pub test/campaign/audio_notice_test.dart`:
  12 passed in both normal test-font and real-font capture runs. Captures add
  `SWAYBOUND_SENSOR_CAPTURE=/tmp/wanderfold-sound-captures`.
- `node scripts/glowworm/build-level.mjs --check`: passed.
- `python3 scripts/chapter5-feedback/build-audio.py --check`: passed.
- `python3 scripts/scenic/build-audio.py --check`: passed.
- `node art/glowworm-cavern/p2-audio/generate.mjs --check`: passed.
- `python3 scripts/chapter5-feedback/balance-backgrounds.py --check`: passed.
- `bash scripts/flutter-tool.sh test --no-pub --concurrency=2 --timeout=2m --reporter expanded`:
  1,297 passed, four existing opt-in tests skipped; final frozen-source run.
- `bash scripts/flutter-tool.sh build apk --profile --target-platform android-arm64 --no-pub`:
  passed; final APK includes the compact notice.
- `bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart`:
  passed with the existing development signing identity.
- `git diff --check`: passed.

An earlier full run overlapped the notice edits and encountered eight layout
assertion failures against the previous compiled widget. It was superseded by
the passing full run above, executed with all source and tests fixed.

## Local rollback boundaries

- `144622e`: Android Chapter 5 prism input and all-eight-bridge regressions.
- `f5bf33f`: microphone calibration/onsets, energy extraction and music routing/gains.
- `9ae6f85`: the single entrance spike and strict saved-checkpoint migration.
- This notice commit contains the compact single-line layout and this
  consolidated evidence. Each behavior change can be reverted individually
  without discarding the other fixes. No push, PR or merge was performed.

Both Profile builds were ready at the end of these checks. They were
subsequently delivered, followed by the haptic/slide update at `339487f`.
See [the final delivery record](../2026-10-04-mobile-pr-delivery/README.md) for
the installation and save-preservation evidence.

Real-device calibration time, clap comfort and perceived scene loudness still
require the owner's test pass. A successful build/launch is not that acceptance.
