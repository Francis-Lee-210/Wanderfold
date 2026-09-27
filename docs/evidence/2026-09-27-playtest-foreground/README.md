# Temporary playtest queue foreground handling — issue #39

The temporary playtest result queue now receives foreground state from its
app-owned service, including when asynchronous initialization finishes. It
checks that state at send entry and before each result, after waiting for local
writes. Backgrounding cancels scheduled retries and stops the remaining batch.
Direct Retry calls use the same check.

An already-started request may finish and persist its receipt. Unsent entries
remain queued, and an uncertain response or failed receipt write retains the
same result ID, session, grant and canonical payload for retry. Returning to
foreground resumes pending work. The existing single-sender guard prevents
parallel batches during rapid lifecycle changes. Disposal also stops later
entries while allowing the in-flight receipt to be persisted.

This follows the existing public-result queue's foreground checks. No UI,
storage schema, API contract or retry backoff was changed.

## Regression reproduction

Before the production fix, the new test held the first response in a batch of
three, backgrounded the service and then released that response. It expected
one API call, but observed three: the original loop sent both remaining results.

From `apps/mobile`, the failing pre-fix check was:

```sh
flutter test --no-pub --reporter expanded test/playtests/result_lifecycle_test.dart --plain-name 'background stops the remaining batch after saving the in-flight receipt'
```

The fixed test confirms the first receipt is stored, two results remain
pending, manual Retry and 60 seconds in background start no new request, and
foregrounding sends only the remaining results.

## Verification

Commands run from `apps/mobile`:

```sh
dart format lib/playtests/result_queue.dart lib/playtests/services.dart test/playtests/result_lifecycle_test.dart
flutter test --no-pub --reporter expanded test/playtests/result_lifecycle_test.dart test/playtests/result_queue_test.dart test/playtests/services_test.dart test/public_play/result_queue_test.dart
flutter analyze --no-pub
flutter test --no-pub --reporter expanded
```

- Focused temporary/public queue suite: 25 passed.
- Analysis: no issues.
- Full current-branch Flutter suite: 689 passed, 1 existing skip requiring
  `kIsWeb`; this change adds no skipped tests.
- `git diff --check`: passed.

Nine new lifecycle cases cover mid-batch backgrounding, background startup and
direct retries, backgrounding during initialization, waiting for initial
persistence, waiting for receipt persistence, rapid foreground transitions,
disposal, lost responses and failed receipt writes. Existing tests retain
coverage for expiration, rejection, file recovery, idempotency and retry timers.

Lifecycle tests use controlled API responses, the existing encoded in-memory
storage fixture and Flutter's test clock. They perform no external submission.
Physical-device background/network behaviour was not exercised for this change.
