# Windridge playtest feedback — 9 September 2026

The user reported that the stalk-like spike looked wrong, a held jump could not
reach Windridge's first ledge despite tilt input, and the marked-shore sensor
rules were unclear. This follow-up fixes the observed live-input route, updates
the shared spike, and explains the existing native station behavior.

## Reproduction and correction

The real `LevelSimulation` plus `EquivalentWorldInput` reproduced the failure.
With continuous +1000 wind, ordinary held jumps from four positions landed back
at floor y=704 rather than ledge y=576. Two positions reached y=587.1 at the apex
(11.1 px short); two were already outside the narrow activation strip and had
less lift. The separately tested station-confirmation path already worked.

The visible field was six cells tall but activation covered only a one-cell
strip at the floor. Leaving that strip stopped fresh wind input during ascent.
The fix aligns activation with the visible field; platform height, wind force,
terrain, collision and global movement tuning stay unchanged. Sustained +800 and
+1000 now land on the ledge from all four positions. Station grip delays, weak
and expired input, and the existing complete routes are also covered.

The only other two campaign wind fields, Wind and Colour and Homeward Light,
had the same defect. Both failed their four-cell first ascent with continuous
+800/+1000; their activation regions now match their fields too. Wind and Colour
still requires the colour mechanism to enable its wind. Tests reach and confirm
that gate normally; no player position, completion or gate state is injected.

[Windridge failure](windridge-live-red.txt), [initial focused checks](windridge-focused.txt),
[other two failures](other-wind-fields-red.txt) and [combined focused routes](wind-fields-focused.txt).
Campaign hashes and briefings were updated. Historical database snapshots and
published versions were not overwritten or relabelled as newly saved revisions.

## Shared artwork and interaction explanation

The original 19 spikes across 15 official maps all used the narrow stalk.
The shared source now draws three connected coral teeth and a neutral folded
paper backing. The original hazard envelopes and positions stay unchanged;
Web and Flutter use the same two resources. Generation changes the spike and
adds its backing; the other 69 sprites retain their previous bytes.

[Before and after](spikes-before-after.png), [editable comparison](spikes-before-after.svg),
and [actual Flutter renderer image](windridge-renderer.png). The last image came
from a temporary static render probe, removed after inspection. The retained
four-direction pixel regression checks that coral stays inside the hazard
bounds and that the neutral backing replaces the thin stalk. These images
establish appearance, not traversal or device performance.

Native sensors still require **Sensor station → Start input → Keep result & play**.
Standing in the marked area does not start collection. The station pauses time;
Keep stops acquisition before returning to movement and gives a three-second
grip interval. Live Equivalent controls are a separate touch-input path; the
corrected wind maps allow that path throughout their marked fields. Instructions
in the station and campaign now state this distinction explicitly. No native
sensor was started during this work.

## Final validation

- [Root npm check](node-check.txt): 80 Web, 6 API unit and 30 contract tests;
  lint, types, art generation and builds passed.
- [Flutter analysis](mobile-analyze.txt): no issues.
- [Full Flutter suite](mobile-tests.txt): **402 passed** in 23 seconds.
- [iOS simulator build](ios-build.txt): passed, Xcode 14.9 seconds. Existing
  dependencies/caches were reused; no clean installation or native plugin change.
- [Install/launch](ios-install-launch.json): existing app updated without erasing
  data, PID 39720. The UI retained the user's two cleared story stages, opened the
  new Windridge briefing and [game screen](ios-windridge.png), and showed the new
  map hash `4245059f2834` in Pause. It was left paused for the user to retry.
- [Source and artifact hashes](verification.json) match the checked source.
  The personal Xcode project file is unchanged and excluded from the commit.

The ascent evidence uses ordinary movement and continuous equivalent input in
the actual deterministic simulation. It is not a claim that physical tilt or a
manual simulator jump was performed. Android native builds were not repeated
for these Dart/map/vector changes. Physical sensing, comfort and user preference
for the new artwork remain user testing; no PR, push or deployment was performed.
