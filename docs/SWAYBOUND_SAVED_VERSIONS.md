# Named Saved Versions

Issue #70 adds durable named authoring checkpoints to the expanded multi-project
Workshop. It does not turn ordinary revision acknowledgements into automatic
history. The initial first-release singleton Draft specification remains a
historical scope baseline; this feature follows the approved authoring expansion.

## Identity and persistence

A Saved Version has its own UUID, parent Working Draft ID, trimmed name (1–80
UTF-16 units), trimmed notes (up to 1,000), captured draft title, exact document,
schema version, SHA-256 canonical content hash, UTC capture time and source
revision. Source revision is provenance, not identity: two intentional named
captures of one revision have different IDs. Name/notes are outside the hashed
level document. Names disallow control characters; notes allow tabs/newlines.

The server validates V2 in authoring mode, so an unfinished stage can be captured.
Historical V1 documents keep their exact schema, payload, hash and stored title.
Opening V1 in the editor uses the existing editable V2 conversion; saving the
draft explicitly commits that conversion. Fixed version duplication retains V1.
Playable desktop/phone and publication validation still apply at those boundaries.

`saved_version` and `saved_version_restore` are separate from
`playtest_snapshot`. Database triggers reject updates to checkpoint and receipt
rows. No API edits/deletes them, and archiving does not delete them. Account/draft
cleanup retains normal foreign-key cascades. Restoring only updates the parent
Working Draft and adds a receipt; it does not change any Saved Version, playtest
session, result, Submission or Approved Version.

## Owner API

Every route derives the owner from the verified session. The optional
`X-Swaybound-Account` header is a session precondition, never authority. Only an
active parent draft is accessible. Other owners (including moderators), other
projects, and archived parents return 404. Unarchiving makes the history
available again. All route bodies reject unexpected fields.

| Route under `/api/v1/drafts/:id` | Request | Response |
| --- | --- | --- |
| `POST /saved-versions` | `requestId`, `expectedRevision`, `name`, `notes` | Fixed version including document; 201 new / 200 retry |
| `GET /saved-versions` | Optional `limit` (1–20, default 10), `cursor` UUID, `excludeAssetPack=paper-theatre-v1` | `versions` metadata and `nextCursor` |
| `GET /saved-versions/:versionId` | None | Fixed version including document |
| `POST /saved-versions/:versionId/restore` | `requestId`, `expectedRevision` | `draft` original acknowledgement and `replayed` boolean |

Lists use `(createdAt DESC, id DESC)` and validate the cursor belongs to the
parent draft. Metadata excludes documents and request fingerprints. The Web
loads at most ten full documents per page for hash-checked tile thumbnails,
then reuses those documents for fixed preview/play. Documents retain existing
contract byte/dimension/entity caps.

Web sends the optional Paper exclusion. Filtering reads each Saved Version's
fixed schema/document before pagination, including implicit-Paper V1; it does
not use the current Working Draft's theme. Omitting the parameter retains the
original list. Fixed reads, restore endpoints, authoring schemas and hashes
remain compatible with Mobile. Web guards restore and duplication before any
save or mutation, so a rejected version leaves the current draft intact.

## Transaction and retry rules

Capture, restore, ordinary draft mutation, playable snapshot creation and
submission creation acquire locks in owner-user then draft order. This serializes
checks and writes against draft save/archive/restore races. Fresh requests compare
the expected saved revision while holding the lock; a mismatch is 409. Restore
increments the current draft revision exactly once, even when restoring identical
content. The old revision number is never reused.

Capture request IDs are unique within a draft. Their canonical request fingerprint
includes expected revision and trimmed name/notes. Identical retries return the
original immutable version even after the draft advances; changed key reuse is
409. Server document/hash/schema/title consistency is checked before capture.

Restore IDs are independently unique within a draft. Their fingerprint includes
version ID and expected revision. The transaction stores the exact public draft
acknowledgement in an immutable receipt. Identical retries return that original
acknowledgement and never write again, even after later saves. Changed key reuse
is 409. Ownership and active-parent checks still apply to retries.

An old receipt is **not the latest draft**. After any successful restore reply,
the Web reads the current draft and compares ID, active state, revision and hash
before replacing the editor. A newer revision leaves local edits/recovery intact
and requires a reload. A network failure keeps the original request key for an
explicit retry, scoped to the account and project in `sessionStorage`.

## Editor preservation

The Saved Versions dialog is modal and serializes its actions. It invalidates
requests on account/session changes and disposal, including the immediate access
change event before account refresh finishes. Late replies cannot repopulate a
new account/project or clear its recovery.

Restore first commits focused inputs and flushes browser recovery. A recovery
failure or storage-generation conflict blocks it. The confirmation offers:

- Cancel, which changes nothing.
- Save a named backup version of the open unsaved edits, then restore.
- Explicitly discard unsaved edits and restore.

A mutable Save draft alone would not preserve unsaved edits after an immediate
restore, so the preservation action also captures a named `Before restoring …`
checkpoint. If that capture has an uncertain outcome, its original capture key
is retained and restoration does not proceed until acknowledged.

Recovery is cleared only after a verified restore, a matching fresh database
read, an unchanged open document and a guarded storage-generation comparison.
The lifetime/document guard is checked inside the awaited browser lock. If local
replacement fails after the server write, the editor remains available for JSON
export and displays the need to reload the database revision. This does not claim
a distributed transaction across PostgreSQL and browser storage.

Duplicate level creates a new Draft with a new identity and revision 1. It never
copies version history, publication IDs, snapshot IDs or playtest credentials.
The editor remains open while the independent copy appears in My stages.

## Verification and acceptance

Run the repository's pinned Node toolchain and prepare the existing dependencies:

```sh
bash scripts/node-tool.sh npm run check
bash scripts/node-tool.sh npm run db:migrate:test --workspace @journalocracy/api
bash scripts/node-tool.sh npm run test:integration --workspace @journalocracy/api
```

`apps/api/test/integration/saved-versions.test.ts` uses the dedicated loopback
PostgreSQL test database and disposable verified accounts. It covers incomplete
V2/V1 capture/restore/duplication, hash checks, immutable rows, owner/project/archive
isolation, bounded pagination, concurrent idempotent requests, save/archive races,
fixed snapshot creation races, stale revisions and unchanged approved versions.
`apps/web/src/versions/` tests response validation, fixed play selection, dirty
restore cancellation, backup preservation, failed recovery, conflicts, receipt
reconciliation, deduplicated copy requests and session/disposal guards.

Browser acceptance uses a disposable verified author and real local API:

1. Create/save an unfinished map; save a named version with notes. Confirm its
   time and geometry thumbnail, then confirm incomplete Play here is rejected.
2. Add start/goal and save a second version. Preview/play the first and second;
   each must keep its own geometry even after further editor changes.
3. Make unsaved changes, open restore and cancel. Verify title, geometry and undo
   history remain. Repeat with Save backup version, then restore; verify the
   backup remains accessible and the Working Draft revision advances once.
4. Restore with another tab changing the draft, and with conflicting browser
   recovery. Verify no open edits disappear; export remains available.
5. Lose the restore response and retry. Verify one revision increment; if another
   save follows the first restore, verify the old acknowledgement does not replace
   the editor. Change account during a delayed reply and verify no late update.
6. Duplicate a fixed version and edit the new level. Confirm independent identity,
   no copied publication/playtest/history, and unchanged source version.
7. Keep a fixed phone playtest and Approved Version before restoration. Verify
   their identities, documents and historical result associations remain intact.

Database/browser execution and screenshots must be recorded on the applied feature
branch before review readiness. Source-overlay tests alone do not establish those
acceptance criteria or a physical phone playthrough.
