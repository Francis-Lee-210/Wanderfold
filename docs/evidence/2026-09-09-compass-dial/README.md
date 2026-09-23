# Compass interaction follow-up

## Change

Feedback on 2-1 North Garden identified that a straight heading slider with north
at both ends did not explain how to operate the compass or why its gate opened.
Heading now uses a circular N/E/S/W dial. In the station, one continuous gold arc
marks the authored target and an outer ring shows real dwell progress. The
production scene displays the needle, beacon and linked gate in the same view.
The room prompt names both action and consequence, then reports the saved
direction after confirmation. The world instrument carries a small bearing tag.

Touch uses a held bearing: drag or tap towards north, release, wait for the ring
to fill, then Keep result & play. New compass station attempts begin opposite
their target; pressing Start alone cannot solve the north lesson. Native input
uses the same readout, with no invented heading when samples are missing. Replay
and synthetic modes identify their own source. Later authored bearings receive
matching labels and target arcs. The in-level equivalent-input panel shares the
round dial and supports keyboard and accessibility adjustment.

`CompassDial` is a presentation/input widget. `StationCompassControl` connects it
to the existing transaction. The deterministic mechanism still owns heading
quality, circular tolerance, dwell and latching. No collision, jump tuning,
sensor plugin, schema, map document or replay fixture changed. North Garden's
content identity remains
`cfd69f137bf5ed34b39fd388baac62b626fef49b57acd5a16ca468d85337d5cb`.

## Validation

Pinned Flutter 3.47.2 / Dart 3.13.2, local checks only:

```sh
export SWAYBOUND_FLUTTER_SDK=/tmp/journalocracy-flutter-3.47.2
export XDG_CONFIG_HOME=/tmp/swaybound-flutter-config
export CI=true FLUTTER_SUPPRESS_ANALYTICS=true
export SWAYBOUND_COMPASS_EVIDENCE="$PWD/docs/evidence/2026-09-09-compass-dial"
bash scripts/flutter-tool.sh test --no-pub --reporter expanded
bash scripts/flutter-tool.sh analyze --no-pub
bash scripts/flutter-tool.sh build ios --simulator --debug --no-pub
```

- Full mobile suite: **459 passed**. [Output](full-mobile-test.txt).
- Analyzer: **no issues**. [Output](flutter-analyze.txt).
- iOS simulator debug build: **passed**. [Output](ios-simulator-build.txt).
- `git diff --check`: passed before staging and commit.

The new tests operate the actual North Garden map after a simulated walk and
jump onto its observation plinth. They check: Start alone remains unsolved;
east does not open the north gate; north first shows partial progress; only a
completed hold opens the preview gate; the live room is unchanged until Keep;
backgrounding cancels the unconfirmed result; confirmation survives input stop.
Other tests exercise N/E/S/W touch positions, crossing north, ignoring the centre
spindle, keyboard and accessibility wraparound, absent native readings, all four
authored cardinal targets, and the in-level saved-direction cue through Retry.

## Images

These are **Flutter widget-test captures**, using the production `StationPage`,
`StationScenePreview` and actual North Garden map. They are not physical-device
or simulator-playthrough evidence. All three layouts were visually inspected;
the small layout includes safe insets and 2× text. Instructions can scroll while
the scene and Start/Keep actions remain available.

| Layout | Wrong direction | Holding north | Gate open |
| --- | --- | --- | --- |
| 844 × 390 | [Before](844-turn-to-north.png) | [Progress](844-holding-north.png) | [Ready](844-gate-open.png) |
| 640 × 360 | [Before](640-turn-to-north.png) | [Progress](640-holding-north.png) | [Ready](640-gate-open.png) |
| 568 × 320, 2× text | [Before](568-turn-to-north.png) | [Progress](568-holding-north.png) | [Ready](568-gate-open.png) |

![North Garden hold progress](844-holding-north.png)

## Native simulator check

The built app was installed into the existing iPhone 16e / iOS 26.3 simulator
(`AD6D9C31-ED62-4BF8-AE35-FFCE7D839D49`) and launched as process 2085, using
`xcrun simctl terminate`, `install` and `launch`. No uninstall or data reset was
performed. The journey still showed **11 / 16** story stages cleared. Both
preference files kept their exact pre-install hashes. The retained progress
backup kept its hash; opening the stage produced a new generation with the same
cleared entries, best times, attempt counts and input records.

The new briefing and “Point north to open the gate” prompt were observed in the
native app. Expanding Equivalent controls displayed the circular compass, and
the instrument showed its N tag. [Actual simulator framebuffer](native-circular-control.png)
is stored in its original rotated framebuffer orientation. The app was left at
2-1's start with the equivalent panel collapsed and no input enabled.

The simulator check establishes installation and visible UI. The station
interaction and linked-gate assertions above come from widget/runtime tests.
Physical magnetic-heading quality, phone orientation comfort and real VoiceOver
gestures remain for device playtesting. Web/backend code was not changed or
retested. This work creates a local commit only; it performs no push, PR or
deployment. The existing personal Xcode signing changes remain uncommitted.
