# Swaybound player review

Reviewed 15 September 2026 against source commit
`fc512b0957cc92b2db9c4d9fd074c9e3886b2d7a`.

This review asks whether a new player can understand, enjoy and recover from
the experience. Course criteria and project requirements were deliberately
excluded. The suggestions below are advisory; no gameplay or interface code
was changed for this report.

**Evidence boundary.** Release QA in Chrome on macOS observed the anonymous
sketchbook opening, the real Dart/JavaScript player and world rendering, and
Pause, Resume and Return to editor working. Local signup, mail verification
and login succeeded. A separate blank database stage was created; a floor,
start and exit were then added, saved as revision 2 and opened in Play here.
Creating a phone playtest also produced a fixed revision, QR, PIN and 24-hour
expiry; no phone completion was performed in that check.
These observations establish useful entry routes, not a complete playthrough.
See the [release verification](SWAYBOUND_RELEASE_VERIFICATION.md) for the final
QA record. This reviewer inspected source and did not play native levels.
Keyboard completion, phone interactions and physical sensors remain separate
checks. File selection was restricted by the browser automation environment;
that is not evidence of an import defect.

The author's earlier report was that App levels **1-1 through 2-2** had been
manually checked, later levels awaited polishing, and Web had not been manually
tested. Preserve that as a historical self-report; the release QA above is
separate. The current campaign contains **15 story stages and 4 device labs**.

## 1. High priority: a missing sensor can end the journey unexpectedly

**Static concern.** Journey information promises that touch alternatives earn
the same progress, and the stage guide says they are always available
([campaign_page.dart:88](../apps/mobile/lib/campaign/campaign_page.dart#L88),
[campaign_stage_guide.dart:108](../apps/mobile/lib/campaign/campaign_stage_guide.dart#L108)).
The current native play screen offers movement/jump controls; its unavailable
sensor dialog instead says that the level needs that hardware and suggests
returning to the level list
([level_screen.dart:1195](../apps/mobile/lib/gameplay/level_screen.dart#L1195)).
Later story stages require the previous clear
([campaign_progress.dart:45](../apps/mobile/lib/campaign/campaign_progress.dart#L45)).
A player who cannot supply an input, or chooses to deny access, therefore has
no visible equivalent route through that stage and may lose access to the rest
of the story. Independent labs remain available.

**Suggestion.** First make the guide accurately describe the current route.
Then consider an explicit optional input alternative or practice access to
later stages, so unavailable hardware does not end a trial. Keep the phone
interaction available for players who want it.

**Teammate observation.** At an accessible sensor stage, deny the permission
once. Record the exact recovery route and whether another story stage can be
reached. Repeat only on a genuinely unsupported device if one is available.

## 2. Medium priority: rhythm puzzles may require too much reading outside play

**Untested usability hypothesis, grounded in source.** The live hint uses
`lesson.action`: for a rhythm lock this is simply “Make evenly spaced beats”.
The beat count and interval are in the longer lesson and campaign guide
([mechanism_lesson.dart:82](../apps/mobile/lib/gameplay/mechanism_lesson.dart#L82),
[level_screen.dart:1094](../apps/mobile/lib/gameplay/level_screen.dart#L1094)).
For example, Echo Workshop changes from two beats about one second apart to
three beats about 1.2 seconds apart
([campaign.json:144](../apps/mobile/assets/levels/campaign.json#L144)).
Visible mechanism progress helps, but a newcomer may repeat the wrong timing
without knowing what to change. Detailed instructions can be reopened through
Pause → Stage guide; they are not absent.

**Suggestion.** Show the current beat count and a short visual timing example
at the active mark, with optional help on demand. Preserve the quiet game
presentation and avoid adding sound that competes with microphone input.

**Teammate observation.** Let a new player attempt each rhythm before reading
the long guide. Record whether they can explain the target, recognise a reset
and adjust their next attempt. Confusion here is not yet a reproduced defect.

## 3. Medium priority: Restart can erase more progress than a player expects

**Static behaviour; accidental use is untested.** The top-bar restart icon
invokes a whole-room reset without a choice or confirmation
([level_screen.dart:823](../apps/mobile/lib/gameplay/level_screen.dart#L823),
[208](../apps/mobile/lib/gameplay/level_screen.dart#L208)).
That clears visited lanterns and mechanism state, while an ordinary death
returns to the saved lantern
([level_simulation.dart:160](../apps/mobile/lib/gameplay/world/level_simulation.dart#L160),
[265](../apps/mobile/lib/gameplay/world/level_simulation.dart#L265)).
The stage guides explain the distinction, but a player trying to recover from
a failed jump may still discard a solved multi-step puzzle.

**Suggestion.** Offer “Return to lantern” and “Restart whole stage” from Pause,
or require confirmation for a whole-stage reset after a checkpoint. Keep a
quick restart available at the beginning of a run.

**Teammate observation.** After solving a mechanism and lighting the next
lantern, ask the player what they expect Restart to preserve before using it.
Note mistaken expectations and accidental touches, especially on small phones.

## 4. Medium priority: New sheet sounds like a new project but replaces the open map

**Static concern.** In either editor mode, New sheet replaces the current
document with a blank one. The distinction from creating a separate project
is explained in its hover tooltip
([Workshop.tsx:107](../apps/web/src/editor/Workshop.tsx#L107)).
Undo works during the current editor session, and browser recovery saves the
replacement. Reopening creates a fresh editor model from that latest document;
the previous Undo stack is not restored
([browser-draft.ts:40](../apps/web/src/editor/view/browser-draft.ts#L40),
[85](../apps/web/src/editor/view/browser-draft.ts#L85)).
A player-author who expects a second sheet can lose the convenient route back
to their first map. Database saving remains an explicit, separate action.

**Suggestion.** Rename this action “Clear this map” and offer a nearby separate
project action where available. Before replacing a nonempty sketchbook, offer
export or confirmation. Keep Undo as the immediate recovery mechanism.

**Teammate observation.** With a disposable map, ask someone to begin a second
map while keeping the first. Watch which action they choose and whether the
result matches their expectation. Do not use their only copy for this check.

## 5. Medium priority: the first saved Web stage has a steeper start than the sketchbook

**Observed behaviour plus an untested onboarding concern.** Release QA created
a blank database stage and successfully made it playable by adding a floor,
start and exit. The source confirms that Create stage uses `blankSheet`, while
a fresh anonymous sketchbook starts with those basics already present
([ProjectLibrary.tsx:25](../apps/web/src/projects/ProjectLibrary.tsx#L25),
[browser-draft.ts:7](../apps/web/src/editor/view/browser-draft.ts#L7)).
Play here validates whether a stage is playable when clicked
([desktop-playtest/index.tsx:11](../apps/web/src/desktop-playtest/index.tsx#L11)).
Someone who enjoyed the immediate sketchbook preview may be unsure how to get
the same result after creating an account.

**Suggestion.** Offer “Starter stage” beside “Blank stage”, or show a small
checklist that points to ground, traveller start and exit as they are added.
Keep a truly blank stage for experienced authors.

**Teammate observation.** Time an unassisted first Create stage → Play here
attempt. Note which missing element the player discovers last, and whether
the validation message tells them what to do next.

## 6. Low priority: chapter 2 labels make progress and feedback ambiguous

**Static presentation concern.** The current visible titles are **2-1 · North
Garden**, **2-3 · Prism Observatory** and **2-4 · Chime Relay**. Their internal
chapter ordering is consecutive
([campaign.json:87](../apps/mobile/assets/levels/campaign.json#L87)).
There is no visible 2-2 entry. This is a numbering inconsistency, not proof
that a playable map is missing, but it makes “I tested through 2-2” hard to map
to the current build.

**Suggestion.** Make visible numbering consistent without changing stable
stage IDs, and retain a short old-to-current title note if names change again.
For this trial, record the full displayed title, stage ID and commit alongside
any feedback. Ask whether a newcomer thinks a stage is missing after 2-1.

## Suggested trial order

Start with one first-time phone player and one first-time Web author. Prioritise
the unavailable-input route, checkpoint/restart expectations and the first
playable saved map. Then observe rhythm learning and map-preservation choices.
Keep reports specific: action, expected result, actual result, stage title,
device and input mode. The [team playtest guide](SWAYBOUND_TEAM_PLAYTEST_GUIDE.md)
contains setup steps and a feedback template.

The [code review](SWAYBOUND_CODE_REVIEW.md) covers implementation concerns;
the [course function review](SWAYBOUND_COURSE_FUNCTION_REVIEW.md) evaluates
functional coverage separately. Neither is a substitute for watching an
unprompted player learn the controls.
