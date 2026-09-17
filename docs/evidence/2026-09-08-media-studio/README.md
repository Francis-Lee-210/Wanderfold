# Local media acquisition and feature milestone

This is a partial Swaybound Goal milestone, not completion of the campaign, device labs or physical sensor validation. [Source hashes and check results](verification.json) identify the implementation independently of a later commit ID.

The final local iOS build ran on iPhone 16e / iOS 26.3 in Simulator, bundle `nz.ac.auckland.cs734.swaybound`, PID 86006. The same process returned from the observed system Home screen with collection stopped. Main-source tests and a source-only checkout both passed **180 mobile tests**; analyzers passed for Mobile and the private plugin. The clean checkout built unsigned iOS in 32.6 s and initially built Android debug APK in 27.1 s. The final Android-only permission/optional-feature correction rebuilt in 4.8 s and passed inspection of the merged XML. The installed main iOS build took 8.9 s. Android compilation is not Android emulator or physical-device execution.

| Observed flow | Actual result | Evidence |
| --- | --- | --- |
| Passive nine-family probe | Simulator microphone available but access required; camera unavailable; location unimplemented | [AX capability table](ios-native-capabilities.txt) |
| Start microphone without permission | Stayed stopped with persistent permissionRequired; no automatic prompt or capture | [Screenshot](ios-access-required.jpg), [AX](ios-access-required.txt) |
| Synthetic PCM hum | Quiet baseline → comfortable-note calibration → ready value 750, quality 1000 | [Screenshot](ios-synthetic-hum.jpg), [AX](ios-synthetic-hum.txt) |
| Synthetic clipped PCM | Previously ready pitch became degraded with no usable value, quality 0 | [Screenshot](ios-synthetic-clipping.jpg), [AX](ios-synthetic-clipping.txt) |
| Synthetic red pixel card | Ready circular hue 995, quality 1000; red wraps near zero | [Screenshot](ios-synthetic-colour.jpg), [AX](ios-synthetic-colour.txt) |
| Synthetic opposing colours | Degraded with no usable value, quality 0 | [Screenshot](ios-synthetic-mixed-colours.jpg), [AX](ios-synthetic-mixed-colours.txt) |
| Synthetic covered-camera pixels | Lit-surface calibration → ready relative brightness 63, quality 1000 | [Screenshot](ios-synthetic-shadow.jpg), [AX](ios-synthetic-shadow.txt) |
| Background and return | Same PID; idle, no usable value, explicit Start required | [Screenshot](ios-returned-stopped.jpg), [AX](ios-returned-stopped.txt) |

All JPEGs are unmodified CUA screenshots of the actual Simulator window. AX text was captured from the same interface; trailing whitespace was normalized for repository hygiene. The images are diagnostic screenshots, not raw camera frames. Synthetic sound/pixel buffers remain in memory and traverse the same extraction/calibration code used by the native media adapter.

The media code uses the pinned record/camera plugins, a separate native authorization request, bounded PCM/ROI processing and a single foreground owner. Tests cover no implicit permission request, stop during pending initialization, background cleanup, interrupted/oversized streams, confidence/saturation preservation, stale/reset handling, calibration and invalid media. Actual native capture, permission dialogs/denial, live camera preview, phone audio routes and comfort were **not exercised** in this simulator session. No microphone permission was granted and no actual microphone or camera data was collected.

The clean checkout was created from the staged index, excluding the user's unstaged iOS Team/identity edits. All 19 changed mobile/plugin source or dependency files matched staging, the working copy and the clean checkout byte-for-byte. The installed simulator app used the user's existing bundle identity; the clean iOS build used the tracked baseline identity. The user's project file stayed byte-identical with SHA-256 `2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`.

Dependency review found legacy storage permissions and an inherited required-camera flag in the merged Android manifest. The app removes READ/WRITE_EXTERNAL_STORAGE and explicitly overrides camera.any's required attribute. Final clean and main merged manifests are checked for no external-storage permissions and optional camera, any-camera, autofocus and microphone features; the verified declarations are recorded in JSON. Only Android manifest/source-provenance documents changed after the full Dart/iOS check; the Android builds were repeated for that correction.

No backend/Web behavior changed and their earlier checks are not reported as fresh runs. No physical installation, push, PR, deployment, public tunnel, external message or purchase occurred. Location, replay, safe-station gameplay integration, campaign/lab content, final art/audio and remaining product requirements stay under the active full Goal.
