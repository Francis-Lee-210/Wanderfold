# Sensor Studio local evidence · 2026-09-08

This records the first native acquisition milestone after `0b3ef17`. The exact changed-source SHA-256 values and check results are in [verification.json](verification.json); all 22 changed mobile/plugin source files matched the final clean-source checkout. This is not full-project or physical-sensor acceptance.

The iPhone 16e / iOS 26.3 simulator ran the actual debug app. CUA clicked the UI; screenshots are unmodified native captures. Exported accessibility text only normalizes trailing whitespace. The screen names and normalized values are derived diagnostics, not raw hardware logs.

1. [Native unavailable](ios-native-unavailable.jpg): entered Sensor Studio, probed without permission prompts and pressed Start. The simulator's missing accelerometer remained unsupported with no usable value. [All nine capabilities](ios-native-capabilities.txt) distinguish missing hardware, iOS ambient-light restriction, unknown proximity and the three adapters still unimplemented.
2. [Synthetic tilt](ios-synthetic-tilt.jpg): selected Synthetic fixture → tilt → Start. The UI showed calibration before becoming ready with normalized value 750 and quality 1000/1000. The image explicitly labels synthetic input. [Accessibility text](ios-synthetic-tilt.txt).
3. [Synthetic magnetic interference](ios-synthetic-magnetic-interference.jpg): selected Magnetic heading, which stopped the former source; selected magneticInterference and started. The fixture's initial steady period was ready, then quality fell to 0/1000 and the UI reported degraded with no usable value. [Accessibility text](ios-synthetic-magnetic-interference.txt).
4. [Returned stopped](ios-returned-stopped.jpg): used the simulator Home control, observed the system home screen, then brought the known bundle back to the foreground. The same app process (PID 78693) retained the page with collection stopped and no usable value. It did not auto-start. [Accessibility text](ios-returned-stopped.txt).

Final review also added a regression for a capability refresh revoking access while a pulse was already queued; no queued input can override the denied state. All four UI captures were refreshed using that final build.

The first visual pass exposed an incorrect positive fallback message for missing hardware and a low-positioned readout on short landscape screens. The final page uses two columns on wider landscapes and a scrolling stack on narrow windows. Two widget cases cover 844×390 and 600×320, including absence of the false available message.

Main mobile analysis and all 151 tests passed. The bridge Dart library analysis passed. The clean source-only checkout passed offline resolution, analysis, 151 tests, an unsigned iOS simulator build and Android debug APK build. Initial fresh builds took 27.0 s / 21.8 s; final builds after the UI correction took 17.8 s / 7.5 s. Main iOS was also rebuilt after that correction. No hosted Dart versions were upgraded; only the repository-local plugin was added.

No microphone, camera or location adapter, processed replay, native gameplay station integration, Android emulator launch, real sensor measurement or production-art gate is claimed here. The complete Goal remains active. No physical install, push, PR, deployment or external message occurred.
