# Swaybound Community Features

This document defines the community forum, player feedback and map rankings added by Issue #106, with recovery, discovery and report-evidence improvements in Issue #129. These features extend the later Swaybound Web product scope; they are not requirements of the historical first release MVP.

## Forum

- A signed-in user may create a public post with a title and plain-text body. Posts may link to an approved version of a public Publication.
- Authors may edit or soft-delete their own posts. A deleted post closes its discussion and retains its URL.
- Comments and replies share one chronological floor sequence per post. Floor 1 is the first comment. Replying to a comment records a same-post target but always creates a separate floor.
- Floor numbers are allocated while the parent post row is locked in a PostgreSQL transaction. Deleted floors retain a placeholder and their number. Retried create requests reuse their request ID and return the original result.
- Only public names from AuthorProfile or usernames appear in community content. Email addresses, auth sessions and private user IDs are never returned in public responses.
- Forum search uses literal, case-insensitive title/body text and the author's actual public display name. A profile name replaces the username for author search as it does for the displayed byline.
- The optional map filter selects a Publication and includes posts linked to any of its approved versions. Hidden or blocked maps do not match a map filter. Search conditions live in the URL; changing them begins at the first page.
- Post attachments and forum map filters share a searchable public-map picker with cursor pagination. An attachment retains its selected approved version when the picker search changes or the Publication gains a new version.
- Forum and report queues keep their existing chronological order and UUID keyset cursors. A boundary row remains usable after editing, hiding, deleting or resolving it. Loaded content remains visible on read failures, with the failed operation's reason and retry control.

## Votes and player reviews

- A recommendation vote belongs to a Publication and is unique per account. `PUT` stores the requested vote state, including withdrawing it; retries are idempotent. Publication authors cannot vote for their own maps.
- A Player Review belongs to one approved Publication Version. It contains one 1–5 star rating and plain-text note per account and version. Authors cannot review their own Publication. Editing or removing a review does not affect another version.
- Publishing a later Approved Version does not transfer the prior version's reviews. Publication votes remain attached to the Publication.
- Player feedback is separate from publication approval and moderator decisions.
- The saved review baseline and the in-progress rating/body are separate. Public refreshes and same-account session recovery retain unsaved input; a confirmed different account or fixed version starts a fresh form. Writing stays hidden while session confirmation is unavailable.
- A verified save/delete receipt immediately advances the local revision. A failed subsequent refresh retries reads, not the acknowledged write. An uncertain write or conflict offers **Reload saved review**, retaining input while updating the saved revision before an explicit new submission.

## Unsaved changes and account return

- Posts, replies, floor edits and player reviews register with one Community leave guard. Route and query changes, Back/Forward, local form replacement and sign-out offer **Keep editing / Discard changes and leave**. A successful submission clears that form's reminder; other unsaved forms remain protected.
- Refresh/close uses the browser's native warning. Community drafts stay in mounted memory during same-account recovery; no browser-persisted Community draft store is added. A discarded page or confirmed account change clears its draft.
- Suspended reply requests keep their original request ID, body and target. Scope changes reset task state and isolate late callbacks. Recovery enables an explicit retry of that same request, so an already accepted floor is returned rather than duplicated.
- Community sign-in links carry a validated same-origin, supported Community return path, query and hash. Only current, server-confirmed sign-in completion follows it. Verification and recovery callbacks preserve it; abandoned or stale account completions cannot navigate later.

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
- The server captures `reportedContent` in the transaction accepting a post/floor/review report: schema version, target type, target revision, body and applicable title/rating. It describes text accepted by the server at report time, rather than an earlier browser-rendered revision. An open report retry retains the original evidence after later edits or takedowns.
- Migration `20261004160000_community_report_evidence` adds nullable JSON evidence, type/shape constraints and immutable accepted evidence/final-resolution protection. Existing reports stay `null`; historical text is never fabricated from a current target. The nullable column also permits an older API during an upgrade.
- Only the administrator queue exposes that evidence, alongside the current revision, text and deleted/hidden state. Reporter acknowledgements contain only report identity/status. The page shows separate readable previews and an explicit historical-evidence gap for old records.
- The queue follows `nextCursor` and automatically replenishes after the loaded batch is resolved. It declares an empty queue only after no subsequent cursor remains.

## Routes

The Web Community adds `/community/forum`, `/community/forum/new`, `/community/forum/posts/:id`, `/community/forum/posts/:id/edit`, and `/community/rankings?sort=votes|rating`. Existing public map details include feedback for the displayed fixed version. Administrators review content reports at `/community/moderation/content`. These paths are registered in the shared React Router route table; internal links navigate in place, while ranking order and floor references stay in the URL and browser history.

New HTTP routes live under `/api/v1/community` and use the existing Fastify authentication, validation, error and throttle conventions. All writable ownership is derived from the session on the server.

`GET /api/v1/community/forum/posts` accepts the following optional query fields:

| Field | Meaning / bound |
|---|---|
| `q` | Trimmed literal title/body substring, at most 80 characters |
| `author` | Trimmed literal substring of the displayed public author name, at most 60 characters |
| `publication` | Visible Publication UUID; matches its associated approved versions |
| `cursor` | Original UUID keyset boundary, including a boundary now hidden or removed |
| `limit` | 1–50, default 20 |

Filters combine with AND. Ordering remains post creation time descending, then UUID descending. Resolution-queue ordering remains creation time ascending, then UUID ascending.

## Acceptance workflow resource boundary

Issue #106 requires real PostgreSQL concurrency/persistence checks and authenticated Chromium/WebKit journeys. The supplementary Community acceptance workflow isolates these disposable database and captured-mail fixtures from the ordinary `CI checks` job, following the existing separate auth-flow acceptance pattern. It does not split the core job into application, routing or aggregation jobs, or add a matrix, schedule or deployment trigger.

This additional runner is an intentional resource exception reviewed with PR #108. It uses one Ubuntu job, the pinned Node/npm versions and locked dependencies, read-only repository permissions, no production credentials, cancellation of obsolete PR runs and the existing 10-minute PR / 15-minute manual budgets. Draft PRs allocate no runner. Required public/private payload, floor pagination, live-ranking eligibility and administrator-authorization regressions run against the fresh dedicated PostgreSQL service before browser acceptance.
