# Local community workshop

The Web community uses the existing local account/API/PostgreSQL services. Start
them with [the local backend guide](SWAYBOUND_LOCAL_BACKEND.md), then open
`http://127.0.0.1:5173/community`. Keep the same `127.0.0.1` origin for account
cookies and draft recovery. This is local validation; no remote publication or
deployment is performed by these controls.

Paper Theatre and implicit-Paper V1 are Mobile-only. Web lists, author pages,
rankings and administrator review/report/blocked queues hide their fixed
versions. Direct links show a Mobile-only notice without drawing or computer
play. Filtering follows each actual fixed version, even after its author edits
the draft's theme. Mobile and default API access remain available; nothing is
deleted or converted. Non-Paper maps containing retired Paper-only components
remain listed with an unavailable explanation. See [retirement checks](evidence/2026-10-04-web-paper-retirement/README.md).

## Submit and revise a stage

1. Sign in at the workshop, open an account-owned map and save it to the database.
2. Open **Publish**. Choose a public display name and optional biography if you
   have not already saved an Author Profile. The login email is kept private.
3. Enter a stage description and difficulty. The saved map revision, description
   and difficulty become one fixed Submission when you submit it.
4. Follow its **Version history**. An independent moderator can approve or reject
   it with feedback. **Inspect fixed map** shows the exact submitted document,
   SHA-256, rules and asset pack. Later draft edits do not change that document.
5. Withdraw a pending version before submitting another. A rejected or withdrawn
   version stays in history; a corrected submission receives a new version number.
6. **Author’s desk → Manage versions** follows all your publications. When an
   earlier approved version remains public while a new submission is pending or
   rejected, the author card distinguishes the latest submission from that public
   stage. **Hide from community** hides every approved version. **Make available**
   requires an approved version and no moderator block.

Unsaved, conflicting, offline or unconfirmed account state prevents a new
submission. On an uncertain response, **Retry submission · revision …** resends the
original request ID, saved revision and description, even if the draft has since
changed. It never silently submits the newer map. The attempt is kept separately
from editor recovery in account/draft-scoped `sessionStorage`. Storage errors are
visible. Clearing a local attempt does not withdraw a server submission; refresh
history and withdraw there when appropriate.

## Browse a fixed version

**Published stages** works without signing in. Search title/description and filter
by difficulty or declared map input channel. An author byline opens that author's
public collection. Only approved, visible publications appear.

Stage cards open `/community/stages/{publicationId}/versions/{number}`. A detail
page checks the full JSON hash before drawing the map with the workshop's shared
Paper Theatre renderer. Drag or use arrow keys to pan, use the zoom buttons and
**Fit map**, and toggle **Signals**. The preview cannot edit the map.

**Copy version link** copies that fixed version URL; the visible text field also
allows manual copying. **Download stage JSON** offers the validated map document.
**Approved versions** retains earlier approved maps and descriptions. A link to
`/community/stages/{publicationId}` selects the current approved version.

Declared input channels describe a map's design. They do not prove physical
sensor testing. The Web detail remains a map inspection page. Its fixed version
link can be pasted into the implemented mobile public-play entry below. Temporary
mobile playtests remain separate through Web **Playtest & results** and mobile
**Enter workshop playtest** (PIN/QR), in normal as well as debug builds.

## Discuss and review Community stages

Open **Forum** to search conversation titles and post text. **Public author name**
matches the byline visible to readers. **Filter by public map** includes discussions
about all approved versions of that Publication. **Search maps / Load more maps**
are shared by the filter and the new-post attachment picker. Search conditions
remain in the address for sharing and Back/Forward. Each new search starts at the
first page; **More conversations** continues the current filters.

Choose **Write a post**, enter a title and plain-text post, and optionally connect
an approved map version. Searching again does not change the selected attachment.
The fixed link cannot be replaced by editing the post. In a discussion, comments
and replies receive consecutive floor numbers; removed floors keep placeholders.
A suspended or uncertain **Post reply** keeps its original body, target and request
ID. **Retry this floor** explicitly checks that same request and avoids a duplicate
floor. **Discard retry and edit** releases the pending payload for a new attempt.

On a stage's fixed-version page, **Recommend this map** changes its Publication
vote. **Publish review / Update review** saves a rating and text for the displayed
version. Session checks and background reads preserve unsaved rating/text. During
an unconfirmed session the writing controls are hidden; **Check connection /
session** restores the same account's draft. A confirmed account switch clears it.

A successful save/remove receipt confirms the change immediately, even if the
subsequent feedback refresh fails. Use **Refresh player feedback** to retry the
read. An uncertain save or concurrent edit offers **Reload saved review**; it
updates the saved revision and retains your input for an explicit next submission.

Leaving a post, reply, floor edit or review draft asks **Keep editing / Discard
changes and leave**, including Back, changed query links, local form replacement
and sign-out. Browser refresh/close uses the native warning. Successful submission
clears the reminder for that form. Drafts are retained in memory during same-account
recovery; discarded pages are not restored from browser storage. Community sign-in
links return to the original validated path, search and floor anchor after the
server confirms sign-in, including verification/recovery callbacks.

## Play on mobile and inspect received results

1. Open **Published stages** on mobile to browse/search/filter reviewed maps, or
   paste the Web **Copy version link** address into **Fixed public version link**
   and choose **Open fixed version**. This build requires the local loopback
   workshop connection; an arbitrary remote URL is not accepted.
2. Review the title, version, description, declared inputs and **Verified version
   identity**. The app checks the full map hash and local runtime support.
3. Choose **Play this public version**. It requests a 7-day grant for that fixed
   version and enters the ordinary game. The public address contains no temporary
   PIN, session credential or result token; neither an account nor a temporary
   author playtest is used to identify this run.
4. Reaching the actual goal saves the exact completion before sending. The
   completion screen and **Public results** show waiting, received, expired or
   rejected delivery. **Retry public results** preserves the original payload and
   client result ID. A failed initial save offers **Retry saving public result**;
   keep that screen open until saved, or explicitly leave without saving.
5. In the signed-in author's **Author’s desk → Manage versions**, open **Version N
   results**. **Refresh results** and **Older results** show server-received time,
   attempts, duration and reported inputs for that exact approved version. Results
   remain owner-only and contain no grant/token. “Received” means the server
   acknowledged a client claim, not independent verification of sensor use.

An issued run can finish offline; hiding/blocking stops new downloads and grants
while already-issued results can arrive before their 7-day expiry. Completed
payloads survive app restart in independent public-result storage. Backgrounding
pauses gameplay and further retries, with pending delivery resumed in foreground.
Expiry preserves the completion in local history and stops sending. An unfinished
game is not restored after process termination. Debug details additionally offer
**Play an input replay**; the normal game loop must reach the goal and the result
identifies replay input. This is separate from physical sensor evidence.

## Review and handle reports

Moderator status comes from the trusted local API configuration's
`ADMIN_USER_IDS`. A verified account's ID can be read from `/api/v1/me`; changing
the public byline or submitting a role field cannot grant privileges. Preserve
existing configuration entries and restart the API after a deliberate local
configuration change. The browser QA uses its own fictional reviewer.

**Review table → Pending submissions → Inspect and review** opens a fixed map,
its identity, the description and declared input channels. **Approve version**
makes it the publication's selected version. **Reject with feedback** requires a
clear reason. An author cannot approve their own submission, even as a moderator.

Signed-in readers use **Report this version** on the exact approved version they
viewed. **Your reports** retains their original report and final response. Reports
are private to the reporter and moderators. The frontend checks the version UUID
in the acknowledgement, as well as the publication and submitted text.

**Review table → Open reports → Inspect report and map** displays the reported
version, which may be older than the current release. Enter a reason before
blocking or resolving. Blocking the Publication and resolving the Community
Report are separate actions. **Resolve: action taken** requires a current block;
**Dismiss with response** records why no block is needed. A moderator who authored
either the stage or the report must leave the resolution to another moderator.

**Blocked stages** remains available after reports close. Inspect a listed map
and enter a reason to **Remove moderator block**. The author's independent hiding
setting is retained. Public details stay unavailable until both restrictions are
cleared. A moderator can also open **Moderate this publication** from a public
detail page. Review/report decisions remain unchanged by visibility actions.

## Inspect reported Community text

Configured administrators open **Content reports** for post, floor and player-review
reports. **Reported content** shows the text and revision accepted by the server
with the report, plus a post title or review stars when applicable. **Current
content** shows the latest text, revision and deleted/hidden status. Edits, deletion
and hiding do not replace the original evidence. Historical reports explicitly say
that their text at report time was not saved; current text is not a substitute.

Enter a **Decision note**, then **Hide content and resolve** or **Dismiss report**.
Already hidden content offers **Resolve hidden content**. The queue loads further
pages automatically after the current batch is handled; **Load more reports** also
allows advancing before that. Failed reads keep loaded reports and decision notes
and offer **Retry more reports**. An empty queue is shown only after its final page.

## Modification boundaries

| File/module | Responsibility |
|---|---|
| `apps/web/src/community/api.ts` | Account-aware requests, exact response projections, fixed-map validation and hashes |
| `async-state.ts` | Action serialization and stale account/query completion isolation |
| `attempt.ts` | Original submission retry record, separate from editor recovery |
| `PublicationPanel.tsx`, `PublicationHistory.tsx` | Saved-revision submission and owner history/visibility |
| `ProfileForm.tsx`, `AuthorPage.tsx` | Public byline and owner collection |
| `PublicPages.tsx` | Public filters, fixed detail/history, reader reports |
| `ModerationPages.tsx`, `BlockedPublications.tsx` | Independent review, report resolution and block recovery |
| `ui.tsx`, `community.css` | Focus-managed modal, shared-renderer preview and paper layout |
| `navigation.ts`, `CommunityApp.tsx` | Bounded frontend routes and account/session gating |
| `leave-guard.tsx`, `signin-return.ts` | Shared dirty-form navigation, native unload warning and validated account return |
| `CommunityForum.tsx`, `PublicMapPicker.tsx` | Filtered forum/floors, fixed-map selection and readable paginated report queue |
| `CommunityFeedback.tsx` | Publication votes, fixed-version review drafts and acknowledged revision recovery |
| `apps/api/src/community/`, `packages/contracts/src/community.ts` | Forum/filter permissions and server-owned immutable report evidence |
| `apps/api/src/publishing/` | Authoritative permissions, transitions, locks and privacy projections |
| `PublicPlayResults.tsx` | Owner-only fixed-version completion view and server cursor pagination |
| `apps/mobile/lib/public_play/` | Reviewed browsing, fixed-map validation, separate public grant and durable completion delivery |

See [the API protocol](SWAYBOUND_PUBLICATIONS.md) for all bounded requests and
lists. Public pages never need private owner metadata. UI capability flags explain
disabled actions but never replace server authorization. New client behavior must
preserve the existing working-draft save/recovery and temporary-playtest lifetimes.

## Verification and limits

Run `bash scripts/node-tool.sh npm run check` and the API's
`test:integration` command against the dedicated local test database. Actual
browser actions and original screenshots are recorded in
[the community evidence](evidence/2026-09-09-community-web/README.md).

No dependency, map schema, mobile source or signing setting changed in this Web
milestone. Desktop browser flows are verified. Browser download completion,
narrow-screen visual acceptance and public-level mobile gameplay are not claimed
by the desktop evidence. Mobile public play now has 17 passing focused tests,
including actual keyboard and Prism replay completion against test API responses.
The subsequent installed iOS Prism run completed through the real local API,
and its same-version result and complete hash were inspected in the author view.
Android fixed-version system-link loading also passed. See [joint evidence](evidence/2026-09-09-publication-api/README.md); physical sensor acceptance remains separate.
