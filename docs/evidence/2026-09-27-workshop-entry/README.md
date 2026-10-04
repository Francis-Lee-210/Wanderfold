# Built-in workshop sample entry — issue #39

Historical evidence: the sample entrance and bundled map were removed on 2026-10-04. The screenshots and results below describe the earlier implementation.

Home labels the bundled map as **Built-in workshop sample**, with **Included
offline demo.** underneath. **Enter workshop playtest** explains that players
can scan a QR code or enter a test code from the Web editor.

The sample still opens the fixed `assets/levels/workshop-trial.v2.json` through
`BundledLevelPage(workshop: true)`. The playtest entry still opens `PlaytestPage`.
Current documentation now describes those separate sources accurately; earlier
dated evidence retains the labels that existed when it was captured.

## Screenshots

The existing entrance widget test renders the actual app and scrolls to the
workshop entries. These are widget renders, not physical-device screenshots.

- [844×390 landscape](home-workshop-entries.png)
- [568×320 landscape, 1.8× text](home-workshop-entries-large-text.png)

## Verification

From `apps/mobile`:

```sh
SWAYBOUND_SENSOR_CAPTURE=/tmp/swaybound-workshop-entry-ui \
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter \
flutter test --no-pub --reporter expanded test/widget_test.dart
flutter analyze --no-pub
flutter test --no-pub --reporter expanded
```

- Existing entrance/debug navigation tests: 3 passed.
- Analysis: no issues.
- Full current-branch suite: 680 passed, 1 existing skip requiring `kIsWeb`.
- Both screenshots reviewed; workshop labels and helper text remain readable
  at the captured viewport and text sizes.
- `git diff --check`: passed.
