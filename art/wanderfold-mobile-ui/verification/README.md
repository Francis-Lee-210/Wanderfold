# Wanderfold UI verification

The `home-*` and `controls-*` PNGs are rendered from the production widgets by
Flutter tests, using stub navigation callbacks or in-memory preference storage.
They are layout/art evidence, not phone screenshots or physical sensor tests.
The Home harness uses the actual entry labels/icons and 5-1 traveller renderer.

- Home: 844×390 and 568×320 logical pixels, text scales 1.0 and 2.0, insets
  44 left/right and 20 bottom. All four entries have at least 44-pixel targets,
  stay within the SafeArea and require no Scrollable.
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
