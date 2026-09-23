# Community Web verification — 2026-09-09

This is a local Web community milestone on `feat/swaybound-complete-project`,
based on `20e93b8`. The commit containing this directory records the corresponding
source. `source-manifest.json` identifies the exact Web/API/contracts source,
tests and configuration used for the final checks; generated bundles are excluded.
The full Swaybound Goal remains active.

## Environment and test identity

- Real in-app browser at `http://127.0.0.1:5173`, normal compiled API at
  `http://127.0.0.1:3000`, and local PostgreSQL. No mock API supplied browser data.
- Three newly registered, email-verified fictional accounts: author, reviewer
  and reader. Local captured mail was used; no external mail was sent. The author
  explicitly saved the public profile **Foldmaker Studio** through the browser.
- Only the new fictional reviewer's ID was appended to the local API's existing
  `ADMIN_USER_IDS`; prior entries were preserved. No real user was promoted.
  The API was rebuilt and restarted after configuration and route changes.
- Two existing editor-authored official maps were copied into the fictional
  author's own drafts through the actual API before UI testing. They are QA
  copies, not two additional story levels. The original user's drafts were
  preserved. The Firstlight QA draft's title was then changed in the real editor.
- Browser QA finished signed out at the public community. Fictional maps and
  moderation history remain locally inspectable. Credentials stay only in a
  private `0600` temporary file; no password or usable cookie is in this directory.

## Browser actions and observed results

The `.jpg` files are original browser screenshot bytes. Each numbered capture
has an `.ax.json` accessibility snapshot from the same page. They are screenshots
of actual interactions, not generated concepts or reconstructed UI.

| Capture | Actual action/result |
|---|---|
| `01-author-fixed-preview` | Author saved a public byline, submitted Firstlight revision 1 and inspected its fixed map/hash in the Publish modal; editor background was inert |
| `02-author-desk` | Actual pending author submissions appeared with descriptions and management links |
| `03-review-approved` | Separate reviewer approved Firstlight version 1; real approved receipt and original snapshot identity |
| `04-review-rejected` | Reviewer rejected Sway version 2 with concrete equivalent-control guidance |
| `05-author-resubmission` | Author read the feedback and submitted Sway version 3; rejected version 2 and previously withdrawn version 1 remained in history |
| `06-public-browser` | Approved Sway version 3 and Firstlight version 2 appeared in the actual public collection |
| `07-filtered-browser` | `difficulty=moderate&source=tiltX` returned Sway and excluded Firstlight; author byline navigation also showed its two public stages |
| `08-public-version-2` | Firstlight's real editor title change/save produced revision 2; independent approval exposed the Lantern Edition title and new hash |
| `09-public-version-1` | Explicit old version URL still returned Firstlight's original title, map and hash after version 2 approval |
| `10-reader-report-open` | Separate reader reported Firstlight version 1 under `other`; real private open report retained the original text |
| `11-moderator-block` | Reviewer inspected the reported version 1, blocked the fictional Publication and received the actual block acknowledgement |
| `12-blocked-after-resolution` | Report was resolved with action taken; the new blocked-stage list retained the Publication after it left the open-report queue |
| `13-author-hidden-and-blocked` | Author separately hid the Publication; Make available stayed disabled under the moderator block |
| `14-unblock-retains-author-hide` | Reviewer used the blocked list to inspect the map and remove the block; author hiding remained |
| `15-hidden-public-version` | Public fixed-version URL remained unavailable while the author hiding setting was still present |
| `16-author-restored` | Author explicitly chose Make available; the actual restored receipt appeared and public detail became readable again |
| `17-reader-resolution` | Reader still saw the original report and final action-taken response after unblock and restoration |
| `18-anonymous-sway-preview` | Signed-out reader loaded Sway version 3, copied its fixed link, toggled signal lines and used zoom/fit controls; full map hash remained visible |
| `19-final-author-desk` | Final source's author cards distinguish the publication's public state from its latest submission; both QA publications were available |

The flow exposed two UX corrections before completion: pending submissions now
disable new submission until withdrawn/reviewed, and a withdrawal clears the
stale pending receipt. It also exposed the missing route from a resolved report
back to a blocked Publication; the separate blocked-stage list and visibility
controls close that route. Earlier captures precede final card wording and the
additional report-acknowledgement identity check; final automated checks and
capture 19 cover the final source.

## Fixed map identities

| Publication/version | Snapshot SHA-256 | Evidence map |
|---|---|---|
| Firstlight v1 | `1fe3df7a6606daa8cd5f2e61064762c23f8996864b769ded40a47516d631c05f` | `firstlight-public-v1.json` |
| Firstlight v2 | `d9bf3b091911ef8810a6ba76d93d79b645ab04b98c584376f80095a7222e4562` | `firstlight-public-v2.json` |
| Sway v3 | `f25b370edab9a112d5af5b43ead63a0388ef2bdbe7c5450cb9ca0b8d2883b97f` | `sway-public-v3.json` |

Firstlight Publication: `beb9d3e0-73e6-4a29-b974-054978d62d3f`.
Sway Publication: `b5bbc469-26e8-4264-b4d1-8696200ada5e`.
The three evidence documents were downloaded through read-only public API
requests and independently hashed by the shared canonical implementation. They
are not evidence that the browser's file download finished.

`observed-api-state.json` records a subsequent actual API read of all three public
versions, author histories, Firstlight's audit trail and the reader resolution.
It verifies the current version is 2, the old version is unchanged, Sway's states
are approved/rejected/withdrawn, both visibility restrictions are cleared, and the
resolved report points to Firstlight version 1. Temporary verification sessions
are signed out. `verify-browser-state.mjs` contains the assertions and targets
only the local port-3000 service and these fictional records.

## Final checks

Commands ran from the repository root with the pinned Node wrapper:

```sh
bash scripts/node-tool.sh npm run check
bash scripts/node-tool.sh npm run test:integration --workspace @journalocracy/api
bash scripts/node-tool.sh node docs/evidence/2026-09-09-community-web/verify-browser-state.mjs /tmp/swaybound-community-web-fixtures.json
git diff --check
```

- `root-check.txt`: generated art/fixtures, lint, typecheck, **72 Web**, **6 API
  unit**, **24 contract** tests and production builds passed. Web build:
  463.82 kB JavaScript / 125.21 kB gzip.
- `database-tests.txt`: **35 real PostgreSQL integration tests** passed on the
  dedicated `swaybound_test` database. Added checks cover latest fixed submission
  metadata, report capability privacy and independent blocked-stage restoration,
  including pending-before-approval and stale cursor handling.
- Web tests include actual React StrictMode account-lifetime disposal, uncertain
  original-request retry after a later draft revision, pending/withdrawn UI
  gating, unsaved-submission blocking, focus containment/Escape restoration,
  strict response projections and exact report-version acknowledgement.
- `state-check.txt`: the saved verifier passed against the browser-created normal
  database records. Its credential file is intentionally not committed; fresh
  environments should use the general integration suite and repeat the documented
  browser workflow with their own fictional accounts.
- Personal iOS signing hash remained
  `2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`.
  That pre-existing user change is excluded from this milestone. Local credentials
  and environment files remained `0600`. No migration/dependency/lockfile/mobile
  source change was introduced here.

Initial test-only failures were corrected: timestamps needed the contract's
millisecond UTC format; an incomplete blank editor sheet needed a playable
fixture; an unused destructured test variable failed lint. Production playable
validation was not loosened. Subsequent final suites passed as recorded above.

## Remaining acceptance

Public-level mobile loading and version-correlated results are still pending.
No mobile build or simulator gameplay is claimed for this Web change. Earlier
temporary playtest replay evidence remains separate. Browser download completion
and narrow-screen visual behavior were not observed in this desktop pass.

The complete Goal still includes **3/16 story maps currently implemented**, four
independent labs, the dynamic Paper Theatre/performance gate, branding/audio,
Android visual interaction, optional dash, security/recovery and delivery work.
This milestone does not complete that Goal or establish physical sensor testing.
