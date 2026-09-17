# Swaybound code review

Review date: 15 September 2026. Source baseline:
`fc512b0957cc92b2db9c4d9fd074c9e3886b2d7a`.

This is an independent engineering review of the current implementation.
Course marking criteria and repository product requirements were not used as
evaluation criteria. The focus is observable correctness, resource ownership,
persistence, asynchronous work and maintainability. Security assessment and
player/course reviews are separate documents.

The review found four concrete edge cases in microphone retry, result delivery,
campaign recovery and profile reload. These are **static findings**: each is
supported by a source-level execution path, but its proposed reproduction was
not run in this review. No runtime source was changed and no tests, services,
installations or network requests were run. Existing passing suites are
recorded in the [release verification](SWAYBOUND_RELEASE_VERIFICATION.md);
they are not a claim that these paths have been exercised.

Priorities here express engineering impact: **P2** merits a focused fix and
regression check; **P3** is lower-impact behaviour or a measured improvement.
These recommendations do not add a publication condition to the agreed trial.

## Static findings

### CR-1 · P2 · Retrying the same microphone can resume audio before capture cleanup finishes

**Trigger.** Play a microphone stage with music enabled, remain on its gold
mark until input becomes stale, then tap **Tap to retry microphone**. The
problem is visible when the recorder's shutdown/disposal takes time.

**Source and mechanism.** The retry hint calls `_startLiveSensor` with the
same target ([level_screen.dart:1122–1128](../apps/mobile/lib/gameplay/level_screen.dart#L1122-L1128)).
That method uses `_releaseSensor` only when the target differs
([599–627](../apps/mobile/lib/gameplay/level_screen.dart#L599-L627)).
`GameplaySensorInput.start` nevertheless stops the old session before every
start, and `stop()` immediately clears `_captureOwned` while returning an
asynchronous session-close future
([gameplay_sensor_input.dart:120–125](../apps/mobile/lib/gameplay/input/gameplay_sensor_input.dart#L120-L125),
[266–289](../apps/mobile/lib/gameplay/input/gameplay_sensor_input.dart#L266-L289)).

The caller then runs `_syncAudio` before that close settles. For this same-target
retry, `_microphoneClosures` was not incremented, so neither condition suppresses
audio ([level_screen.dart:194–200](../apps/mobile/lib/gameplay/level_screen.dart#L194-L200)).
The ordinary release path does track the full closure
([643–656](../apps/mobile/lib/gameplay/level_screen.dart#L643-L656)). Stale input
does not itself guarantee that the recorder has shut down; the session can
produce a stale status while still running
([sensor_session.dart:402–424](../apps/mobile/lib/sensors/sensor_session.dart#L402-L424)).

**Impact.** Game music/effects can become active while the previous microphone
session is still closing, causing an audible restart during retry and overlapping
the device operations the surrounding code otherwise serialises. The existing
input-generation checks still prevent accepting old session samples; this
finding does not claim that stale samples complete a puzzle or that audio is
uploaded.

**Suggested change.** Make microphone audio suppression include every outstanding
capture-release future, including same-target retries. Route replacement and
retry through one ownership transition, or expose a capture lease whose release
completion is the sole signal that audio may resume. Preserve synchronous
input invalidation independently of the slower device cleanup.

**Focused verification.** Extend the existing live-microphone widget harness:
start a granted session, stop emitting fresh samples without stopping the
recorder, wait for the retry hint, and delay recorder disposal with a completer.
Tap Retry and assert that audio stays inactive until disposal finishes and the
replacement acquisition has performed its audio-stop barrier. Also check that
leaving the mark during that wait cancels the replacement. The existing tests
exercise delayed shutdown after success and pause, but do not exercise this
same-target stale retry
([live_microphone_gameplay_test.dart](../apps/mobile/test/gameplay/live_microphone_gameplay_test.dart)).

### CR-2 · P2 · A temporary-result batch continues starting requests after backgrounding or disposal

**Trigger.** Accumulate at least two pending temporary playtest completions,
start delivery, and background the App while the first request is awaiting its
response. The same path occurs if the service is disposed during that request.

**Source and mechanism.** `PlaytestServices.setForeground(false)` cancels the
retry timer but does not pass foreground state into the queue
([services.dart:73–77](../apps/mobile/lib/playtests/services.dart#L73-L77)).
`ResultQueue.sendPending()` checks `_disposed` only on entry and iterates a
snapshot of all pending entries without another lifecycle check
([result_queue.dart:112–146](../apps/mobile/lib/playtests/result_queue.dart#L112-L146)).
Once the first response and its durable update finish, the loop can send the
next entry even though the App has left the foreground. `dispose` only sets a
flag and disposes notification state
([178–180](../apps/mobile/lib/playtests/result_queue.dart#L178-L180)).

**Impact.** Background/disposed owners can initiate additional network and
storage work. This is different from permitting the one request already in
flight to finish. It consumes resources during a suspended user session and
makes shutdown behaviour depend on the length of the pending batch. The
independent public-result queue already checks foreground/disposal at every
iteration ([public_play/result_queue.dart:101–113](../apps/mobile/lib/public_play/result_queue.dart#L101-L113)).

**Suggested change.** Give the temporary queue the same foreground state
transition and check it before each new request. Allow an already received
acknowledgement to be durably recorded, then stop before starting another
entry. Retain each unsent report and its original identifier for foreground
resumption.

**Focused verification.** Queue two entries behind a controllable first HTTP
future. Background the service, complete that response, and assert that only
one request was issued and the second entry remains pending. Foreground the
service and verify that the second report is sent unchanged. Repeat with
disposal and with permanent rejection of the first entry. The existing service
test covers timer cancellation for one failed entry, not a paused multi-entry
batch ([services_test.dart:8–48](../apps/mobile/test/playtests/services_test.dart#L8-L48)).

### CR-3 · P2 · Coalesced campaign saves can overwrite the only recovery slot

**Trigger.** More than one progress change arrives while a campaign write is
pending, or a failed intermediate write is superseded by a newer change. For
example, disk receives generations 1 and 3 while generation 2 is coalesced away.

**Source and mechanism.** Entering/completing a level advances the progress
generation and requests the existing serial writer
([campaign_controller.dart:67–79](../apps/mobile/lib/campaign/campaign_controller.dart#L67-L79)).
The writer persists the latest progress on each iteration, so successful disk
generations need not be consecutive
([94–108](../apps/mobile/lib/campaign/campaign_controller.dart#L94-L108)).
`FileCampaignStorage.write` chooses its slot using the progress generation
modulo two ([campaign_storage.dart:67–73](../apps/mobile/lib/campaign/campaign_storage.dart#L67-L73)).
Thus writes 1 and 3 both replace `progress-1.json`; `progress-0.json` can remain
absent or much older.

**Impact.** The two-copy mechanism does not reliably retain the immediately
preceding successful save. If the sole/recent slot later becomes unreadable,
recovery can fail entirely or fall back farther than one successful save,
losing additional progress. Temporary-file rename still protects an ordinary
interrupted replacement; the defect is the missing independent fallback after
nonconsecutive successful generations, not a claim that every write tears.

**Suggested change.** Select the older/missing physical slot from the stored
records, or maintain a separate monotonically increasing storage-write
generation. The domain's revision may skip values when edits are coalesced and
should not determine alternation by parity alone. Preserve the existing refusal
to overwrite future-format saves.

**Focused verification.** Write progress generations 1 and 3 to a real temporary
directory, verify that both successful snapshots remain represented, corrupt
the newest copy, and assert recovery of generation 1. Repeat after a simulated
failed write and an actual controller coalescing sequence. Current campaign
tests cover alternating consecutive writes and serialized controller updates
separately; combine these two behaviours
([campaign_test.dart:377–458](../apps/mobile/test/campaign/campaign_test.dart#L377-L458)).

### CR-4 · P3 · Reload saved profile leaves unsaved form text in place

**Trigger.** Open the author's desk with a saved profile, edit the display name
or biography without saving, and choose **Reload saved profile** while the
server revision remains unchanged.

**Source and mechanism.** `ProfileForm` initialises its controlled `name` and
`bio` with `useState` only on mount. Reload fetches the profile and invokes
`onSaved`, but does not reset either local field
([ProfileForm.tsx:7–10](../apps/web/src/community/ProfileForm.tsx#L7-L10)).
The parent keys the form by `profile.revision`
([AuthorPage.tsx:15](../apps/web/src/community/AuthorPage.tsx#L15)). Fetching the
same saved revision does not remount the form, so the edited text remains while
the parent announces that the saved profile is shown.

**Impact.** The visible recovery action does not discard the unsaved edits the
user intended to reload. A subsequent Save submits those edits, making the
notice and fields disagree about which version is present.

**Suggested change.** Explicitly set both local fields from the successful
reload response, or use a distinct reload generation when intentionally
replacing the form. Do not reset fields on every incidental parent render,
which would create a different unsaved-edit loss problem.

**Focused verification.** Mount a saved profile, edit both fields, return the
same revision from `api.profile`, click Reload and assert the original field
values. Also cover a newer revision and an error response that must preserve
the user's edits.

## Architectural suggestions

These are improvement proposals, not additional reproduced defects.

### AS-1 · Consolidate the shared retry/lifecycle mechanism

The temporary and public result services repeat queue opening, retry backoff,
foreground scheduling, listener ownership and disposal. Their queues likewise
repeat serialized edits and acknowledgement handling; CR-2 is a concrete
example of behaviour drifting between them. Start with a small reusable
foreground retry coordinator around injected queue operations, keeping the
protocol parsing, credentials, expiry semantics and result schemas in their
existing domain modules. Use the same lifecycle contract scenarios for both
callers before considering any larger extraction.

Source: [temporary service](../apps/mobile/lib/playtests/services.dart),
[public service](../apps/mobile/lib/public_play/services.dart).

### AS-2 · Give capture/audio transitions one accountable owner

`LevelScreen` coordinates sensor selection, permissions, route visibility,
focus, pause, audio suppression and asynchronous cleanup using several related
flags and counters. `GameplaySensorInput` independently owns a generation and
release future. CR-1 occurs where those two ownership models disagree about
whether capture is finished. Extract the transition state into a coordinator
with explicit start, stop, retry and foreground operations and a small immutable
status for the widget. Its contract should include the full release barrier,
so the widget does not have to infer device lifetime from `source`, `busy` and
`usesMicrophone` separately.

This should be an incremental refactor around existing injected device/audio
adapters. Retain the pure movement/mechanism core and the current provenance
checks. Use delayed-permission, delayed-start and delayed-stop cases to verify
the interface, rather than tests that merely assert private flag changes.

Source: [LevelScreen state and transitions](../apps/mobile/lib/gameplay/level_screen.dart#L148-L206),
[GameplaySensorInput ownership](../apps/mobile/lib/gameplay/input/gameplay_sensor_input.dart#L15-L40).

### AS-3 · Measure repeated mechanism-view work before optimising larger maps

`MechanismSimulation.views` constructs views during each traversal. The fixed
update loop, event-set comparisons, nearby-station lookup, live-input selection
and rendering can traverse the same mechanisms several times per frame.
This is a useful profiling target as authored maps grow, especially on older
phones; this review did not measure a slowdown.

Profile representative dense maps on a physical device first, recording frame
time and allocation rate. If significant, cache a read-only view snapshot per
simulation revision and/or index activation areas. Keep collision and input
semantics fixed, and compare gameplay/replay outputs before and after any
optimisation. Avoid introducing a cache solely because the source contains loops.

Source: [view construction](../apps/mobile/lib/gameplay/world/mechanism_simulation.dart#L255-L266),
[fixed-step lookups](../apps/mobile/lib/gameplay/flame/level_game.dart#L147-L192),
[sensor-target selection](../apps/mobile/lib/gameplay/level_screen.dart#L501-L569),
[render-time lookups](../apps/mobile/lib/gameplay/flame/level_paper_scene.dart#L124-L140).

## Review limits and follow-up order

The review sampled the important runtime and state-management seams rather
than examining every line. It inspected source and relevant existing test
cases; it did not establish physical-device symptoms or benchmark results.
API ownership checks, compare-and-increment saves, fixed snapshot identity and
the shared Dart simulation provide useful existing boundaries to preserve.

A practical follow-up is to reproduce CR-1 through CR-3 with controlled delayed
operations, fix each confirmed path in a focused change, then address CR-4.
The architectural suggestions can follow those concrete fixes if the group
continues development. Neither this review nor passing automated suites imply
whole-product or all-platform acceptance.
