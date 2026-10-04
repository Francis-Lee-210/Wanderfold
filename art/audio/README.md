# Swaybound original audio

`source.mjs` is an editable oscillator score for seven short feedback sounds and
**Paper drift**, a quiet sixteen-second music/ambience loop. Sine partials, gentle
pitch glides and smooth envelopes suggest small paper folds and warm light.
The loop uses a D-major-sixth pad with a sparse four-note figure and no percussion.
Codex authored the score and exporter under the user's Swaybound brief for this
project. These base exports have no third-party samples or external synthesis
dependencies. Chapter 5 additionally uses a credited CC0 crowd recording for
Auckland; see [its source and licence](chapter5/sources/README.md).

| Semantic ID | Duration | Channels | Peak dBFS | Intended trigger |
| --- | ---: | ---: | ---: | --- |
| `jump` | 0.24 s | 1 | -15.4 | Movement controller accepts a jump |
| `landing` | 0.19 s | 1 | -18.4 | Airborne player lands |
| `checkpoint` | 0.88 s | 1 | -14.4 | Newly reached checkpoint |
| `death` | 0.66 s | 1 | -16.5 | Death event |
| `gate` | 0.50 s | 1 | -17.7 | Gate changes from closed to open |
| `mechanism-success` | 0.75 s | 1 | -14.9 | Mechanism becomes usable, or ferry/elevator arrives |
| `completion` | 1.65 s | 1 | -13.6 | Level completion |
| `ambient` | 16.00 s | 2 | -20.4 | Loop during active play, subject to music settings |

All exports are 44.1 kHz, signed 16-bit little-endian PCM RIFF/WAVE. Mono effects
keep the short cues small; the ambience uses a narrow stereo field. The assets
are byte-identical in `apps/mobile/assets/audio` and `apps/web/public/audio`.
The latter includes an `index.html` listening page with native audio controls,
one active preview at a time, a stop button and no autoplay. Open `/audio/` through
the existing Web development server to audition it. Mobile declares `assets/audio/`
and uses the pinned `audioplayers` 6.8.1 package; Web previews use browser-native
audio controls and introduce no additional playback framework.

From the repository root, with the prepared Node runtime:

```sh
bash scripts/node-tool.sh node art/audio/generate.mjs
bash scripts/node-tool.sh node art/audio/generate.mjs --check
```

The generator performs 64-bit synthesis, scales each cue to its recorded peak,
then quantizes to PCM16 without clipping or compression. The fixed-seed paper
texture is a sine-oscillator bank. `manifest.json` contains source/generator
hashes, per-file SHA-256, sizes, duration, peak, RMS, DC offset and boundary data.
Seven finite cues start and finish at exact zero. The loop's frequencies and
modulation fit whole cycles into sixteen seconds. Its virtual closing sample
matches the first sample, and each stereo seam changes by at most 42 PCM units
(0.001282 full scale), below the loop's ordinary maximum adjacent-sample change.
The slope change across either seam is one PCM unit. This checks the waveform;
gapless playback still depends on the platform player.

Validation includes exact generation consistency, an independent Python `wave`
decode and metric/hash check, and macOS `afinfo` format inspection. Physical
speaker/headphone balance, gapless playback and actual microphone isolation remain
device checks; generated waveforms and injected-player tests do not establish them.
The final native iOS/Android builds passed, and the iOS public run completed and
exited through the awaited audio-stop route without an observed stop error. This
is native lifecycle evidence, not an audible playback measurement; the Android
emulator had host audio disabled. See [joint evidence](../../docs/evidence/2026-09-09-publication-api/README.md).

`apps/mobile/lib/gameplay/audio/` contains one injected `GameAudio` interface and
one `AudioplayersGameAudio` platform backend. Each level route owns one loop player
and three reusable effect players. Serialized commands and generation checks
cancel stale plays. `stop()` blocks new cues synchronously, then **awaits every
existing player's stop**, including an in-flight platform play and global audio
session preparation before players exist. A failed stop prevents entry to sensor stations and Settings
(which can open device calibration); the paused screen offers a retry.

The rising pair originally named `station-success` now confirms successful
interactions in ordinary gameplay; its waveform is unchanged. The semantic cue
is `SoundCue.mechanismSuccess`. A bridge becoming usable, a switch completing its
condition, or a ferry/elevator reaching a dock emits one confirmation. Partial
tilt, continuous wind/rail/pressure motion and a held successful state do not.
Timed mechanisms can sound again after expiry and a fresh successful trigger.
An activation and its linked gate opening on the same tick share the success
cue; a separate gate opening retains the muted paper-opening sound.

Microphone successes are retained while capture is running and played only
after its full shutdown barrier completes. Campaign microphone latches release
capture on completion. A non-latching workshop mechanism retains at most one cue
until the player leaves its mark and capture stops; the sound never enters its
own sensor input. Backgrounding, native focus loss, covered routes, pause, restart and
disposal invalidate queued plays. Returning from background/focus loss requires
Continue. A restart interrupted while awaiting audio remains paused. Completion
stops the ambience while allowing its final cue to finish. Music and effects have
independent switches and share a 0–100 volume setting, separate from haptics.
Version 1 preferences migrate to a new version 2 file while retaining the original.

Feedback observes the movement controller's accepted-jump branch and landing
support transition. Level events supply checkpoints, death, gate opening,
mechanism activation and completion. Success and gate snapshots avoid inventing
feedback when a checkpoint is restored or a level is restarted; confirmed
station changes are heard on the first resumed world step.
These notifications do not alter movement or mechanism calculations.

Focused tests in `test/gameplay/audio/` exercise the real backend through injected
platform players, bounded reuse, delayed play cancellation, failed stops, disposal,
ordinary movement and success events, microphone-close deferral and cancellation,
and the mounted settings lifecycle. Preference
tests cover strict v1 migration and preservation of the old file.

Use iOS `AVAudioSessionCategory.ambient` and preserve ordinary Android routing
(`isSpeakerphoneOn: false`, `stayAwake: false`). These are supported by the
[audioplayers audio context API](https://pub.dev/documentation/audioplayers/latest/audioplayers/AudioContext-class.html),
[iOS category reference](https://pub.dev/documentation/audioplayers/latest/audioplayers/AVAudioSessionCategory.html)
and [Android context reference](https://pub.dev/documentation/audioplayers/latest/audioplayers/AudioContextAndroid/AudioContextAndroid.html).
The [official getting-started guide](https://github.com/bluefireteam/audioplayers/blob/main/getting_started.md)
documents asset sources, awaited stop/dispose and per-player volume. The dependency
and its platform implementations use the MIT licence; the original oscillator
assets above contain no third-party audio.
