# Wanderfold UI verification

The `home-*` and `controls-*` PNGs are rendered from the production widgets by
Flutter tests, using stub navigation callbacks or in-memory preference storage.
They are layout/art evidence, not phone screenshots or physical sensor tests.
The Home harness uses the actual entry labels/icons and 5-1 traveller renderer.

- Home: 844×390 and 568×320 logical pixels, text scales 1.0 and 2.0, insets
  44 left/right and 20 bottom. All four entries have at least 44-pixel targets,
  stay within the SafeArea and require no Scrollable. The additional
  `home-568-2x-notice.png` verifies the invalid-link notice alongside all four
  targets on the shortest, large-text layout.
- Controls: 568×320, the same insets and both text scales. Capture shows a local
  joystick-size/opacity draft and a dragged action button. Sliders are reachable
  through the compact inspectors; Save/Undo/Back remain visible. The static
  preview uses 5-1's existing scenery/terrain/hero assets without a simulation.
- Fonts for deterministic captures are loaded from the selected Flutter SDK;
  Georgia is loaded from macOS when available. Device font fallback can differ.

Reproduce from the repository root:

```sh
SWAYBOUND_FLUTTER_SDK=/path/to/flutter-3.47.2 WANDERFOLD_CAPTURE=1 \
  bash scripts/flutter-tool.sh test --no-pub \
  test/gameplay/wanderfold_home_test.dart \
  test/preferences/controls_page_test.dart
```

These captures were inspected for traveller visibility, title/orb contrast,
botanical labels, contained targets and accessible footer actions. An actual
launcher mask, Home parallax response and two-finger comfort require a device.
The concept-selection approval does not imply final icon or UI acceptance.

[Implementation and full validation record](../../../docs/WANDERFOLD_MOBILE_UI_REDESIGN_GUIDE.md#14-implementation-record-and-review-handoff)
records final commands, local checkpoints and remaining physical-device gates.

## Actual native simulator evidence

`ios-simulator-home.png` and `ios-simulator-controls.png` are actual simulator
unrotated framebuffer screenshots from the `bfa311e` Home build: iPhone 17 Pro, iOS 26.5, default
text size and landscape orientation. Build/install/startup, Home → Settings →
Controls, side swapping, Save, process restart and persisted mirrored state were
verified through native UI, then default sides restored. No physical phone was
modified or played. The later preview accessibility correction `2f2cbf9` is
covered separately by tests; it changes semantics without changing paint.

Signed iOS Profile and Android Debug builds passed. Android package metadata
shows Wanderfold with the original application ID. No configured Android AVD
was available, so no Android launch/touch result is claimed. Real launcher masks,
motion response, upgrade preservation and Profile performance remain pending.

## 4 October owner feedback captures

`controls-844-feedback.png` shows the larger inline Joystick/Action inspectors,
full painted backdrop, compact footer and outlined Back. The `controls-568-1x`
and `controls-568-2x` captures were regenerated for the updated compact editor.
Jump now shows an arrow and the gameplay stick fades when idle; the editor keeps
its preview stick visible. These captures use production widgets and in-memory
preferences, and are separate from the final physical iPhone installation.
See [feedback validation and native delivery](../../../docs/evidence/2026-10-04-wanderfold-playtest-feedback/README.md).
