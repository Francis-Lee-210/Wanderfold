# Local coarse-location evidence

These are local iPhone 16e / iOS 26.3 simulator observations through CUA. No physical phone was installed or sampled. Core Location uses **simulated system locations**; Native API describes the acquisition path, not proof of physical GPS.

## Observed paths

- `ios-access-required`: opening Studio/probing and pressing Start on the location channel leaves permissionRequired, no usable value and an explicit access action. Start did not open the system prompt.
- `ios-denied`: the explicit action opened the real simulator OS prompt; choosing Do Not Allow left denied and a system-settings/equivalent-input explanation.
- `ios-granted-stopped`: after resetting only this app's simulator location permission and selecting Allow Once, the screen remained idle with no value. Granting permission did not start collection.
- `ios-one-shot-held`: the first accepted system-simulated sample produced 713. Injecting a new location did not change that held result. An earlier `simctl set 0,0` was not corroborated by the returned seed and is **not** counted as a successful coordinate-to-seed check; the API is allowed to return a recent cached fix.
- `ios-native-simulated-904`: after `simctl location <simulator> set 45.5,45.5`, explicit Recenter / restart produced **904, quality 1000** through the native plugin and shared Dart feature/session path. These public fixture coordinates are not the user's location.
- `ios-returned-stopped`: CUA Home reached SpringBoard; returning with simctl retained process **91995** and displayed idle/stopped with no usable value. Capture did not restart on foregrounding.
- `ios-synthetic-734`: selecting Synthetic fixture and starting produced **734**, with the explicit no-hardware-measurements label.

JPEG files are unmodified CUA screenshots. AX text has only trailing whitespace and final-newline normalization. Initial captures correspond to the 18 file hashes in `initial-verification.json`, based on local commit `08d9752` plus the listed source changes. The later bounded combined-start delivery correction changes `sensor_session.dart` and its test only; the native permission/conversion code is unchanged. Final verification/captures are recorded separately so earlier captures are not presented as exact final-Dart screenshots.

## Scope of proof

The portable Swift executable and Kotlin JUnit test consume the same 21 fixtures (cell boundaries, dateline/poles, accuracy/age limits and non-finite rejection). They verify converters without invoking hardware. Mobile tests check typed seed rejection, explicit permission-only access, a 15-second wait, faults, five-minute holds, clear/generation barriers and delayed combined media startup without changing the seed timestamp.

Physical positioning, approximate-location behavior on actual phones, Android LocationManager delivery, native acquisition timeout with absent providers and user comfort remain device/runtime checks. These captures do not prove completed safe-station gameplay, normalized replay, finished device labs or the complete campaign.

## Final source verification

`verification.json` identifies the final 18 source/fixture files; each matches the staged index, working copy and source-only checkout `/tmp/swaybound-location-clean.c9xwaeey` byte-for-byte. The final app was reinstalled and launched as process **96289**. `ios-final-native-904` again shows the native simulator fixture at **904 / 1000 quality**, and `ios-final-stopped` shows explicit Stop discarding it. The earlier Allow Once grant expired after terminating the earlier process; the final smoke used another explicit Allow Once action and a separate Start.

Final main and clean analyzers passed; both ran **185 mobile tests** successfully. Plugin library analysis passed. Main iOS/Android builds took 10.9 s / 7.2 s; clean final rebuilds took 9.4 s / 7.2 s (initial source-only builds were 33.8 s / 32.4 s). Clean Kotlin unit testing passed offline: one JUnit method checks all 21 shared rows. The same Swift fixture executable passed all 21. Both merged Android manifests contain coarse-only location access, omit fine/background/storage permissions and keep all seven location/media hardware declarations optional. No hosted Dart dependency or lock version changed; JUnit 4.13.2 is a test-only Gradle addition.

The user's iOS project identity/signing file remains unstaged and unchanged at SHA-256 `2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`. No remote operation or physical-device installation occurred.
