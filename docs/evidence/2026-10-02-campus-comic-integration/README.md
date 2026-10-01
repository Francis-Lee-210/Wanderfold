# Campus comic integration verification

Date: 2026-10-02. Local feature branch only. No push, PR or merge.

## Art integration milestone

All fifteen official tutorial stages use the approved campus comic direction.
The character uses C01-A v4, a 56-world-unit reference height (13% of the reference
viewport), measured foot anchors, and the selected halftone silhouette edge.
Hiwa includes the English and Māori signs. North Garden uses a clock whose
12 o'clock target retains the existing north-heading input and lock rules.

`CampusAppearance` is passed only through the official campaign entry. The
adapter reuses `LevelPaperScene`, state-driven mechanism painting and Chapter 5's
`GouacheAssets` loader. It adds texture cropping, world-scale tiling, character
pose selection and single, aspect-preserving landmark panoramas. Simulation and
movement code are unchanged. Public levels, experiments and Chapter 5 keep their
existing rendering paths. No Web editor art package was added.

At this milestone all fifteen map files are byte-identical to the immutable
[P0 baseline](../2026-10-02-campus-comic-baseline/README.md), including hashes,
terrain, entities, links and channels. Colour removal is a separate milestone.

### Commands and results

Commands run from the repository root with Flutter 3.47.2 / Dart 3.13.2:

```sh
python3 scripts/campus-comic/build-art.py --check
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze --no-pub
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter SWAYBOUND_CAMPUS_ART_CAPTURE=../../art/campus-comic/production/review/p2 bash scripts/flutter-tool.sh test --no-pub test/campaign/campus_art_test.dart --reporter expanded
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/campaign/campaign_layout_test.dart test/campaign/campaign_widget_test.dart --reporter expanded
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub --reporter expanded
```

- Export validation: 10 original masters / 38 named regions, all hashes valid.
- Analysis: no issues.
- Art tests: 4 passed, including actual image decoding, alpha checks and all
  fifteen entry screens at 844 × 390 with safe-area insets.
- Campaign route/layout widgets: 8 passed. Tests wait for asset loading before
  exercising checkpoint navigation and provide test-only native plugin stubs.
- Complete Mobile suite: 951 passed, 2 opt-in captures skipped.
- All fifteen map bytes match P0, checked against its stored SHA-256 values.

[Review gallery](../../../art/campus-comic/production/review/index.html) includes
the original-atlas animation viewer and real widget screenshots in `p2/`.
Automated inputs and simulated safe areas do not prove physical-device sensor
behaviour, performance or comfort. iOS/Android build and final route evidence
will be recorded below after the separate colour-removal change. The user waived
real-phone save backup; no real-phone save was accessed.

Raw command logs are local ignored files alongside this record. The commands,
counts and committed screenshots are the portable verification evidence.
