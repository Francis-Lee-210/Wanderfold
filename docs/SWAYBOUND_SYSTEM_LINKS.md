# System play links

Normal and debug builds receive two separate custom-link forms: `swaybound://play/session?token=…` for temporary workshop playtests, and `swaybound://play/publications/{publicationId}/versions/{number}` for fixed approved public versions. Home also exposes **Enter workshop playtest** and **Published stages**. These entries use the existing loopback API; they do not configure an internet deployment or verified public domain.

## Behaviour

| App state | What happens to a valid link |
|---|---|
| Cold launch or foreground Home | Temporary link: prefill Local playtest. Public link: open and verify its fixed version detail |
| Playing, using a sensor station, scanning, or on another page | Keep the current page and retain one pending link per type; open it after returning Home |
| Background | Retain the link and wait for foreground Home |
| The same link is already pending or its page is open | Keep the existing page and any edits; do not stack duplicates |
| Several different links arrive while busy | Keep the latest valid link in each separate inbox; public detail opens first when both are pending |

For a temporary link, the player still chooses **Load playtest**, reviews the verified title/revision/hash, then chooses **Play verified snapshot**. Delivery only prefills the credential and does not request a snapshot. For a public link, the detail downloads and verifies that fixed version; only **Play this public version** requests a separate 7-day grant and opens gameplay. Neither link starts camera/microphone capture or gameplay automatically. Public-result retries remain independent of link delivery and pause further attempts while the app is backgrounded.

Each inbox keeps one pending and one active entry in memory only; the public inbox holds a version address, not a credential. Closing the active page releases its deduplication scope, so explicitly opening that link later works again. Restarting the process discards pending links. A malformed link shows a generic dismissible notice on Home and does not replace a pending valid link. It is not displayed in an error or retained as raw input.

## Boundaries and ownership

- `lib/playtests/link_inbox.dart` reuses the strict protocol validator, additionally requiring a token rather than a six-digit PIN for system delivery. The supported scheme, host, exact path, query count and token alphabet are checked; credentials cannot select a server or navigation destination.
- `lib/public_play/link_inbox.dart` accepts only fixed public version addresses validated by `protocol.dart`. The custom public URI has no query, fragment or token. The mobile manual field also accepts the fixed Web URL `http://127.0.0.1:5173/community/stages/{publicationId}/versions/{number}`. Public links cannot be used as temporary PIN/QR credentials.
- `lib/main.dart` receives the initial platform route and full `RouteInformation`. Its observer consumes platform routing before the default named-route handler. Initial navigation always establishes Home, avoiding fallback route errors containing a credential.
- A route observer and foreground checks drain the inbox after a frame, only at the root Home route. No existing route is popped or replaced. A link-opened playtest remains active while its gameplay/scanner children are open.
- `PlaytestPage.initialCredential` only prefills the editable field. The existing protocol, snapshot hash/rules validation, request bounds and durable result queue are unchanged. An injected `PlaytestServices` remains owned by its caller; the normal app owns its default service.
- iOS registers the `swaybound` URL scheme and enables Flutter deep linking in `Info.plist`. Android keeps the `VIEW`/`DEFAULT`/`BROWSABLE` filter limited to `swaybound://play/session` and adds a separate `/publications/` prefix filter; the Dart parser enforces the complete fixed-version path. Flutter deep linking is enabled. No new plugin, dependency, signing configuration or permission is needed. The existing iOS camera purpose string now also explains QR scanning.
- Both link paths and pending-result restoration are enabled in normal builds. Movement Test Room and Sensor Studio remain debug entries; public **Play an input replay** is also debug-only. Verified domain association and remote endpoint policy remain future deployment work.

Custom URL schemes do not establish exclusive app ownership. Other installations can register the same scheme; iOS may request confirmation and Android can require app selection. Server-issued access and snapshot validation are still required. Do not use this local registration as evidence of Universal Links or verified Android App Links. See [Flutter delivery behaviour](https://docs.flutter.dev/ui/navigation/deep-linking) and [Android intent-filter guidance](https://developer.android.com/training/app-links/create-deeplinks).

## Local verification

Use Flutter 3.47.2 / Dart 3.13.2 and the [Android local setup](SWAYBOUND_ANDROID_LOCAL.md). From `apps/mobile`, run:

```bash
flutter analyze
flutter test test/playtests/link_entry_test.dart --reporter expanded
flutter test --reporter expanded
flutter build ios --simulator --debug
flutter build apk --debug
```

For an OS-entry smoke test, the following public, non-issued fixture cannot resolve a real map. Select the intended simulator explicitly. On iOS, install the new simulator build and confirm any system Open dialog:

```bash
xcrun simctl openurl <simulator-udid> 'swaybound://play/session?token=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'
```

On the selected Android emulator, use a package-scoped intent rather than a component-only launch, so the registered URI filter participates:

```bash
adb -s <emulator-serial> shell am start -W -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -p nz.ac.auckland.cs734.journalocracy_mobile -d 'swaybound://play/session?token=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'
```

The automated tests cover initial and warm platform messages, both platform route animations, background deferral, scanner/PIN retention, actual mounted-game identity, mismatch rejection and explicit snapshot loading. Actual iOS screenshots, Android process evidence and source/build hashes are in [this milestone's evidence](evidence/2026-09-08-mobile-links/README.md). Android page interaction, physical devices and public-link ownership are not claimed by the launch smoke test.

The focused public-play tests additionally cover fixed public-link parsing, cold detail entry without issuing a grant, and ordinary keyboard/Prism replay completion with exact result delivery. The subsequent native iOS public link → reviewed Prism version → normal replay gameplay → real API receipt → author view journey passed. The Android public system link also loaded and verified that fixed version. See [joint evidence](evidence/2026-09-09-publication-api/README.md); these observations remain separate from physical-device and public-domain verification.
