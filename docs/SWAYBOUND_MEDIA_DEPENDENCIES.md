# In-memory mobile media dependencies

Mobile owns exact `camera: 0.12.1` and `record: 7.1.1`. Their publisher documentation and downloaded source were checked on 2026-09-08. They provide camera preview/frame streams and mono PCM streams; Swaybound owns permission entry, foreground cancellation, bounded feature extraction and channel calibration. No file-recording, still-photo, video-recording or media-upload path is called.

The application lockfile added these packages without upgrading an existing locked version:

| Package | Locked version |
| --- | --- |
| camera | 0.12.1 |
| camera_android_camerax | 0.7.4+7 |
| camera_avfoundation | 0.10.3 |
| camera_platform_interface | 2.13.1 |
| camera_web | 0.3.5+5 |
| cross_file | 0.3.5+5 |
| flutter_plugin_android_lifecycle | 2.0.35 |
| flutter_web_plugins | Flutter SDK |
| record | 7.1.1 |
| record_android | 2.1.2 |
| record_ios | 2.1.1 |
| record_linux | 2.1.1 |
| record_macos | 2.1.1 |
| record_platform_interface | 2.1.0 |
| record_web | 2.1.2 |
| record_windows | 2.2.3 |
| stream_transform | 2.1.2 |

All 16 hosted packages contain BSD-3-Clause license text. Their notices are retained in the packages and Flutter's dependency license collection; Flutter's SDK license covers `flutter_web_plugins`. Federated desktop/Web packages are lockfile dependencies, not claims that this mobile feature is supported or tested on those platforms. Native transitive libraries remain governed by their distributed notices.

The reviewed camera publisher baseline is Android API 24+ and iOS 13+. Both iOS implementations include Swift Package Manager manifests compatible with the existing application integration. The application adds camera and microphone usage descriptions and Android permissions; camera/any-camera/autofocus/microphone features are explicitly optional. The record Android manifest adds only `RECORD_AUDIO`. CameraX's plugin also declares legacy external-storage access for its file-capture features; Swaybound explicitly removes both READ/WRITE_EXTERNAL_STORAGE during manifest merging because it uses memory streams only. The final merged manifest is checked after rebuilding. The private bridge checks media capability/authorization passively and makes a permission-only request from the explicit access button. Start checks authorization again before opening a plugin stream. No background media service or effective storage permission was introduced.

Camera ownership belongs to `MediaSensorDevice`: the preview uses its controller, and every stop invalidates pending initialization before disposal. Only a low-resolution image stream is requested, with audio disabled. The camera's central half is sampled on a 16×16 grid at a maximum callback processing rate of 10 Hz. BGRA, three-plane YUV420 (including UV pixel stride two), and tightly packed NV21 are validated before access. The camera plugin does not expose a capture timestamp in `CameraImage`; diagnostic timestamps therefore represent Dart callback receipt, conservatively translated to the native boot clock. They must not be reported as measured hardware latency.

The merged Android output initially retained `camera.any required=true` despite the app's false value. The app therefore explicitly replaces the plugin's `android:required` attribute. Final XML inspection confirms all four camera/microphone feature declarations are false and neither external-storage permission remains. See [Android feature filtering](https://developer.android.com/guide/topics/manifest/uses-feature-element) and [manifest merge markers](https://developer.android.com/build/manage-manifests#node_markers). Recheck the merged output whenever these plugins change; reviewing the source manifest alone missed this inherited requirement.

Audio requests signed little-endian PCM16, 16 kHz mono, a 1600-byte stream buffer, and no optional automatic gain, echo cancellation or noise suppression. Actual hardware routing and platform delivery still need device testing. Extraction retains a 50 ms analysis window and one pending byte. Packets over 8192 bytes fail closed. Only RMS, clipping fraction, estimated pitch and confidence leave extraction. Neither RMS nor camera luminance is a calibrated physical meter.

Primary references: [camera publisher documentation](https://pub.dev/packages/camera), [record publisher documentation](https://pub.dev/packages/record), [CameraX image analysis](https://developer.android.com/media/camera/camerax/analyze), [Android permission lifecycle](https://developer.android.com/training/permissions/requesting), [Apple media authorization](https://developer.apple.com/documentation/avfoundation/requesting-authorization-to-capture-and-save-media). The Apple page exposed a JavaScript-only shell to the browser; exact API availability is additionally checked by compiling against the installed SDK.

Actual local test, clean-source and simulator results belong to the execution log and corresponding evidence directory. Physical capture, audio routing/interruption, comfortable thresholds, colour/exposure behaviour and measured device performance are separate pending checks.
