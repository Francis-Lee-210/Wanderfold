# Swaybound Community Features

This document defines the community forum, player feedback and map rankings added by Issue #106. These features extend the later Swaybound Web product scope; they are not requirements of the historical first release MVP.

## Forum

- A signed-in user may create a public post with a title and plain-text body. Posts may link to an approved version of a public Publication.
- Authors may edit or soft-delete their own posts. A deleted post closes its discussion and retains its URL.
- Comments and replies share one chronological floor sequence per post. Floor 1 is the first comment. Replying to a comment records a same-post target but always creates a separate floor.
- Floor numbers are allocated while the parent post row is locked in a PostgreSQL transaction. Deleted floors retain a placeholder and their number. Retried create requests reuse their request ID and return the original result.
- Only public names from AuthorProfile or usernames appear in community content. Email addresses, auth sessions and private user IDs are never returned in public responses.

## Votes and player reviews

- A recommendation vote belongs to a Publication and is unique per account. `PUT` stores the requested vote state, including withdrawing it; retries are idempotent. Publication authors cannot vote for their own maps.
- A Player Review belongs to one approved Publication Version. It contains one 1–5 star rating and plain-text note per account and version. Authors cannot review their own Publication. Editing or removing a review does not affect another version.
- Publishing a later Approved Version does not transfer the prior version's reviews. Publication votes remain attached to the Publication.
- Player feedback is separate from publication approval and moderator decisions.

## Map rankings

- The recommendation ranking sorts by vote count descending, Publication creation time ascending, then Publication ID ascending.
- The player rating ranking applies only to a Publication's current Approved Version and requires at least five visible, non-deleted reviews.
- Ranking uses `rating-v1`, a fixed 3-star prior with weight 5:

  ```text
  score = (sum_of_stars + 5 * 3) / (review_count + 5)
  ```

- Rating ties sort by review count descending, Publication creation time ascending, then Publication ID ascending. The page also displays the ordinary average and review count.
- A ranking response stores the first 200 eligible positions for five minutes in PostgreSQL. Cursor pages keep their captured order and positions; current votes, visible-review totals, averages and scores are refreshed before each page is returned. The server removes maps that are hidden, blocked, unavailable, no longer on the captured current version, or below the rating ranking's five-visible-review threshold. Removed positions are not backfilled, so continuing a cursor never repeats surviving maps. Refreshing the first page captures a newly ranked order.

## Moderation and privacy

- Signed-in readers can report a post, floor or Player Review. One open report per reporter and target is accepted at a time.
- Only server-configured administrators can view the report queue, resolve reports, or hide/restore community text. Every visibility change records the actor, reason and time.
- Reporting does not automatically hide content. Hidden material is excluded from public reads, map feedback and rankings.
- Community bodies are plain text rendered as text nodes. Requests use existing authenticated sessions, account preconditions, Origin/Host protections and PostgreSQL-backed request throttles.

## Routes

The Web Community adds `/community/forum`, `/community/forum/new`, `/community/forum/posts/:id`, `/community/forum/posts/:id/edit`, and `/community/rankings?sort=votes|rating`. Existing public map details include feedback for the displayed fixed version. Administrators review content reports at `/community/moderation/content`. These paths are registered in the shared React Router route table; internal links navigate in place, while ranking order and floor references stay in the URL and browser history.

New HTTP routes live under `/api/v1/community` and use the existing Fastify authentication, validation, error and throttle conventions. All writable ownership is derived from the session on the server.

## Acceptance workflow resource boundary

Issue #106 requires real PostgreSQL concurrency/persistence checks and authenticated Chromium/WebKit journeys. The supplementary Community acceptance workflow isolates these disposable database and captured-mail fixtures from the ordinary `CI checks` job, following the existing separate auth-flow acceptance pattern. It does not split the core job into application, routing or aggregation jobs, or add a matrix, schedule or deployment trigger.

This additional runner is an intentional resource exception reviewed with PR #108. It uses one Ubuntu job, the pinned Node/npm versions and locked dependencies, read-only repository permissions, no production credentials, cancellation of obsolete PR runs and the existing 10-minute PR / 15-minute manual budgets. Draft PRs allocate no runner. Required public/private payload, floor pagination, live-ranking eligibility and administrator-authorization regressions run against the fresh dedicated PostgreSQL service before browser acceptance.
