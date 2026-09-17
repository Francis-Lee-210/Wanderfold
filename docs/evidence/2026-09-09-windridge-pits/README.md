# Windridge pit recovery — 9 September 2026

The user reported being stranded in the two deep pits and requested spikes on
both floors. They separately confirmed that the normal jumps already passed
manual testing. This update adds four ordinary definition-2 upward spikes at
zero-based cells (14,21), (15,21), (18,21), (19,21), preserving terrain, wind,
platforms, movement rules and checkpoint positions. The manifest identity and
briefing describe the revised map; historical saved snapshots are untouched.

The focused test reaches the upper checkpoint through normal movement, walks
off each column, and checks death followed by restoration at x=400, feet y=576.
Before the edit, both cases [failed](before.txt): the player remained alive at
(502,690) and (630,690). After adding the spikes, [both pass](after.txt), with
exactly one death, attempt 2, and the upper checkpoint still active.

Commands used from the repository root with the pinned toolchain:

- `bash scripts/node-tool.sh node --input-type=module`: shared contracts
  `parseLevelV2(map, 'playable')` passed and `canonicalHash` produced the
  [new map identity](change.json).
- `SWAYBOUND_FLUTTER_SDK=/tmp/journalocracy-flutter-3.47.2 bash scripts/flutter-tool.sh test --no-pub test/campaign/windridge_walk_test.dart --plain-name 'Windridge pit'`:
  two expected failures before the edit, then two passes.
- The same Flutter wrapper with `analyze --no-pub`: [no issues](analyze.txt).
- The same wrapper with `test --no-pub`: [424 passed](tests.txt).
- The same wrapper with `build ios --simulator --debug --no-pub`:
  [passed](ios-build.txt), cached Xcode build 9.1 seconds.

The existing iPhone 16e simulator app was updated and launched (PID 59083).
The [native screenshot](ios-pits.png) visibly shows spikes in both pits; Pause
confirmed map `694a36ff6958`. The journey retained the user's 3 cleared stages
and was left on the stage list with **Continue · 1-4 · Prism Crossing** available.
The fall/recovery evidence comes from the real deterministic simulation; normal
jumping was the user's manual verification. No native sensor was started.

The personal Xcode project identity/Team file remains unchanged at SHA-256
`2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`
and is excluded from the local commit. No push, PR or deployment was performed.
