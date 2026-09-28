# Alpine production evidence — 2026-09-29

These are actual Flutter production-painter and widget-tree captures, not new concept illustrations or browser screenshots. `scene_capture_test.dart` deliberately selects scene/camera states; `authored_route_test.dart` separately traverses the maps through production physics. UI captures use loaded fonts and synthetic author inputs. See [the worklog](../../ALPINE_PRODUCTION_WORKLOG.md) for exact commands and limitations.

## Traversal and shared controls

| Rainy foothills | Snowline |
| --- | --- |
| ![Rainy foothills](foothills-0.png) | ![Snowline](snowline-0.png) |

| Upper ascent | Climbing at 844×390 |
| --- | --- |
| ![Upper ascent](upper-0.png) | ![Cliff controls](cliff-ui-844.png) |

[Small landscape UI, 667×375](cliff-ui-667.png). These are entry/camera views, not a complete route atlas; the route continues upward beyond each viewport.

## Camp performance

| Handshake | Pouring |
| --- | --- |
| ![Handshake](camp-2.png) | ![Pouring](camp-7.png) |

| Handoff | Drinking |
| --- | --- |
| ![Handoff](camp-11.png) | ![Drinking](camp-16.png) |

| Walking outside | Pointing |
| --- | --- |
| ![Walking](camp-22.png) | ![Pointing](camp-28.png) |

![After the scene, one independently controlled traveller remains at the exit](camp-31.png)

## Summit

| Before dawn | Sunrise and lookback |
| --- | --- |
| ![Before dawn](summit-2.png) | ![Sunrise](summit-44.png) |

## Machine evidence

- [Workspace check](alpine-root-check.txt): generated resources, lint, types, tests and builds.
- [Shared desktop runtime](alpine-desktop-test.txt): Dart checks and compiled JavaScript smoke cases.
- [Mobile analysis](alpine-analyze.txt) and [full test result excerpt](mobile-test-result.txt).
- [Focused renderer/UI capture tests](alpine-capture-test.txt).
- [Web build result](web-build-result.txt) and [unsigned iOS profile build](alpine-ios-build.txt).
- [Authored-route timings and content identity](route-timing.json): ideal synthetic inputs, not human or hardware measurements.

Browser permission was declined; no browser interaction or screenshot claim is made. Physical-device acceptance, frame-time measurements and final user visual approval remain pending.
