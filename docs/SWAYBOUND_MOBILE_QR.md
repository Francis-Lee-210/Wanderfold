# Mobile QR entry

Local playtests now offer **Scan workshop QR** alongside PIN/link entry. Opening
the page does not acquire a camera. **Start camera** explicitly initializes the
rear camera and requests camera access if needed. No microphone permission is
requested for scanning. Missing/denied camera access leaves **Use PIN instead**
available. Backgrounding invalidates pending acquisition/decoding and stops the
camera. Returning never automatically starts it, including after a system
permission dialog; press Start again when ready.

Images are copied into bounded luminance buffers in memory, never saved or
uploaded. YUV420/NV21 first-plane luminance and BGRA8888 respect row padding.
Frames are sampled no more frequently than once per 300 ms, with at most one
decoder running. Dimensions over 4096 or malformed strides are rejected before
indexing; downsampling bounds decoder input to 640 pixels per side. Decoding runs
in a Dart isolate on the mobile platforms. Physical camera focus, lighting,
orientation/preview fidelity and sustained performance still need device QA.

A recognized QR is accepted only through the existing restricted playtest-link
parser. External URLs, duplicate token fields and PIN-only QR payloads are
rejected. The scanner never navigates to a decoded URL, selects an API host or
loads a map directly. After the camera closes, **Use this playtest** returns the
link to the entry page. **Load playtest** still performs server resolution and
canonical snapshot verification before the player can start the level.

## Modification points

| Module | Responsibility |
| --- | --- |
| `apps/mobile/lib/playtests/qr_decoder.dart` | Bounded pixel conversion, QR decoding, protocol acceptance |
| `apps/mobile/lib/playtests/qr_capture.dart` | Rear-camera ownership, throttling, cancellation and cleanup |
| `apps/mobile/lib/playtests/qr_scanner_controller.dart` | Single decode in flight, source generations, results and failure state |
| `apps/mobile/lib/playtests/qr_scanner_page.dart` | Explicit capture UI, foreground lifecycle and safe navigation |
| `apps/mobile/lib/playtests/playtest_page.dart` | Entry selection and existing snapshot review |

The scan route is reached from the playtest entrance, outside a running sensor
station. It owns and releases its camera before returning. Do not add a route
that can acquire this scanner concurrently with another camera owner.

## Decoder provenance and fixtures

Mobile adds exact [zxing2 0.2.4](https://pub.dev/packages/zxing2/versions/0.2.4),
a BSD-3-Clause pure Dart QR implementation. It reuses the existing camera plugin,
avoiding an additional native camera/ML stack. The early implementation guide's
`mobile_scanner` package suggestion is replaced by this bounded adapter for that
reason. Flutter tooling added only `zxing2 0.2.4`, `charcode 1.4.0` and
`fixnum 1.1.1`; it did not change any pre-existing locked version. Resolved license
texts are preserved in [mobile QR licenses](licenses/mobile-qr-dependencies.txt).

`scripts/generate-mobile-qr-fixtures.mjs` uses the Web's independently implemented
`qrcode@1.5.4` encoder to produce PNG fixtures and a public payload manifest in
`apps/mobile/test/fixtures/qr/`. All values are deliberately non-issued. Regenerate
from the repository root with `bash scripts/node-tool.sh node
scripts/generate-mobile-qr-fixtures.mjs`. The mobile tests decode actual PNG pixels,
including rotations, reduced contrast and padded camera-plane forms. They also
exercise permission denial, pending initialization, stale decoding and navigation
cleanup. They are image-fixture and lifecycle evidence, not physical lens tests.

OS-level URI registration remains separate upcoming work. Pasted links and this
in-app scanner already pass through the same strict credential protocol; neither
claims that tapping a link in another app launches Swaybound.
