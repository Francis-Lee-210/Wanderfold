# Account authoring and learning plan

Approved for execution on 1 October 2026 as a follow-up to
[#41](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/41).
W01–W08 here are new work-package IDs, separate from the historical W01–W14
acceptance matrix in `WEB_OPTIMIZATION_SPEC.md`. Product UI, guides, mail and
formal collaboration material use English.

## Approved decisions

- Signup and reset require at least eight characters, an ASCII uppercase letter,
  a lowercase letter and a digit; special characters are allowed. Password and
  Confirm password have independent visibility controls and a live checklist.
  Backend validation matches the UI. Login does not apply new creation rules.
- The owner explicitly deferred **W02 real mail** on 1 October because no mail
  service or sender is configured. Do not create or implement that issue in this
  run. Local captured mail remains clearly identified development evidence;
  receipt in a real user's inbox remains unverified.
- Verified accounts become the authoring route. Existing anonymous recovery
  data receives explicit import or export before retiring its editor entry.
  Public browsing and account-specific recovery remain available.
- **Editor Guide**, **Gameplay Basics** and **Mechanism Guide** use contextual
  `?` hints on hover/focus and a relevant sidebar on click/touch/keyboard. Add a
  searchable, linkable **Learn** page and an optional **Create your first level**
  checklist. Help preserves map, fields, selection, viewport and history.
  In-game help pauses and releases input; the user explicitly resumes.
- **Saved Version** is a named fixed authoring document, including unfinished
  structurally valid maps. It differs from a mutable **Working Draft** revision,
  a playable **Level Snapshot**, an **Approved Version**, game **Checkpoint**
  and editor Undo. Restore advances the draft revision and preserves fixed
  versions and historical results. Versions can be previewed, played and copied.
- Authors choose dimensions beyond the present 16–128 columns / 12–64 rows.
  Capacity is based on measured resource use across Contracts, API, Web and
  Dart, with failures before expensive allocation and existing wire/hash
  compatibility. The earlier specification's fixed-axis scope is superseded.
- Exact dimensions, snapped boundary dragging, **Fit to content** with margin
  and four-direction **Add space** share Preview → Apply/Cancel and one undo.
  Origin changes translate layers, objects, tracks and activation regions;
  complete structural bounds include bridge sweeps and moving activations.
- **Sensor controls** show nearby affected mechanisms, action and progress.
  First explicit manipulation starts equivalent input; Stop/reset stays clear.
  Single-mechanism inspection belongs under **Advanced tools**. Shared physics
  stays in Dart; browser controls do not prove physical phone sensor operation.

## Work packages

| Package | Issue | Deliverable | Dependency |
| --- | --- | --- | --- |
| W01 | [#67](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/67) | Password confirmation, visibility, validation | None |
| W02 | Deferred by owner | Real verification/reset mail | Service, sender and recipient-accessible URLs |
| W03 | [#68](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/68) | Account authoring, legacy import/export | W01 and existing local verification |
| W04 | [#69](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/69) | Contextual help and three guides | Update chapters with W05–W08 |
| W05 | [#70](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/70) | Named fixed versions, restore and duplicate | Owner/concurrency persistence design |
| W06 | [#71](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/71) | Author-defined sizes across clients | Capacity and compatibility validation |
| W07 | [#72](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/72) | Boundary resizing, Fit and Add space | W06 |
| W08 | [#73](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/73) | Direct sensor controls and feedback | Contextual help integration |

## Delivery and acceptance

Start each package from latest team `main` on a fresh issue-named branch.
Deliver implementation, meaningful tests, documentation and actual UI images
in focused PRs. Test dependent packages together before combined acceptance.
Follow `CONTRIBUTING.md`: local tests and agent review do not replace non-author
team approval, required remote checks or merge. Issues stay open until normal
review and delivery complete.

The local combined journey covers verification/sign-in, legacy work preservation,
map creation/expansion, contextual learning, mechanism play, two saved versions
and restore, and existing fixed publication identity. Exercise invalid passwords,
save/restore conflicts, capacity failure and session expiry. Real inbox receipt
and physical-phone play require separate evidence. With W02 deferred, this run
cannot claim the complete external-email journey passed.

Use pinned Node/npm and Flutter/Dart. Do not run iOS builds or unrelated Android
CI. Record actual commands/results, browser engines, source commit and unrun
acceptance items in each PR's evidence.

## Delivered work packages

The seven authorized packages are implemented and locally verified in the
original team checkout. W02 remains deferred by the owner. Each package has a
focused PR; base dependencies keep the review diffs separate. All seven are
in review, with nonauthor team approval and merge still outstanding. The PR
pages are authoritative for the latest commit and remote check status.

| Package | Delivery PR | Base dependency | Actual evidence |
| --- | --- | --- | --- |
| W01 | [#74](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/pull/74) | `main` | [Passwords](evidence/2026-10-01-passwords/README.md) |
| W03 | [#75](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/pull/75) | #74 | [Account authoring and preserved legacy work](evidence/2026-10-01-account-authoring/README.md) |
| W04 | [#77](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/pull/77) | #75 | [Learn and contextual Help](evidence/2026-10-01-learning/README.md) |
| W05 | [#79](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/pull/79) | #77 | [Named fixed versions](evidence/2026-10-01-saved-versions/README.md) |
| W06 | [#80](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/pull/80) | #79 | [Shared map capacity](evidence/2026-10-01-large-maps/README.md) |
| W07 | [#81](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/pull/81) | #80 | [Complete boundary rebase](evidence/2026-10-01-map-boundary/README.md) |
| W08 | [#82](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/pull/82) | #81 | [Direct sensors and combined regression](evidence/2026-10-01-sensor-controls/README.md) |

Final combined source checks passed Web **316**, API **8** and Contracts **58**,
with generated assets/catalogue, lint/typecheck, actual shared Dart compilation
and production builds. The real PostgreSQL/API suite passed **72/72**. Both
Chromium and WebKit passed the eight-case sensor matrix, Learn/editor Help,
real saved-version/restore journey and existing local Issue 50 journey. The
sensor evidence distinguishes verified-owner fixtures, real account/database
flows and explicitly synthetic lifecycle/client-report events. W06 separately
records the full Dart parser/runtime tests and measured large-map cases; no
native platform build was run.

Land these PRs in dependency order. After a predecessor lands, synchronize and
retarget the next PR to latest `main`, rerun applicable checks and obtain fresh
review. Issues remain open until the normal delivery workflow completes.
Real inbox receipt, physical phone sensors and deployment retain their separate
acceptance boundaries.

## Approved usability follow-up — 4 October 2026

The owner approved implementing every finding in the current Web product audit,
on latest team main with the shared-theme mechanism work retained. This follows
W03/W04/W08 authoring flows and preserves the existing paper/green visual
identity. The detailed current implementation decisions are in
[the authoring usability specification](WEB_OPTIMIZATION_SPEC.md#authoring-usability-follow-up--4-october-2026).

Palette search and category navigation remain visible above the scrolling
materials; a compact **Theme and scene** disclosure contains the selectors,
existing guidance and a real rendered scene illustration. The creation form
shows the same scene mapping before Create. The illustration is a small
display-only sheet; actual defaults, theme-change confirmation, placement,
undo, compatibility and import/export behavior stay unchanged.

My stages lazily reads hash-checked server documents for saved thumbnails and
accurate Theme/Scene labels. Cache scope includes account/revision/hash, with
two concurrent reads and at most 20 retained records. Account/access changes,
collection changes and refresh invalidate private pending work. A valid newer
GET revision advances metadata and image together; a moved archived record is
removed from the wrong collection. Browser recovery content cannot replace a
saved preview. Failure/retry remains local to the illustration, so Create and
Open stay usable. Extreme maps have a whole-map structural overview, and
legacy documents retain their legacy labels and wire identity.
Alpine static illustrations wait for decoded modules and paint in sequence
within the existing 24MB artwork budget. Completed canvases stop subscribing
to module-cache updates, so several visible Scenes cannot repeatedly evict and
redraw each other. This does not change gameplay painting or cache capacity.

Deliver code, focused tests, and Chromium/WebKit preview evidence under
`docs/evidence/2026-10-04-web-authoring-usability/previews/`. Run the existing
theme-authoring script with `THEME_AUTHORING_PREVIEWS_ONLY=1` for all eight
Scene choices, saved-card labels, extreme dimensions, newer-revision races and
GET/hash/artwork failure retries. The isolated fixture never uses the live
port-5173 draft or database. Full checks and the other audit findings are
accepted together; this preview evidence does not stand in for real
save/publication/QR/PIN or physical-device acceptance. No API/schema, map
format, snapshot hash, new artwork or dependency change is required.

The final isolated preview matrix passed **6/6 journeys** across Chromium and
WebKit, including control/fallback geometry and completed Alpine snapshot
stability. The [preview evidence](evidence/2026-10-04-web-authoring-usability/previews/README.md)
records the actual fixtures, source hashes, commands and screenshots; combined
authoring acceptance remains in the parent evidence record.

## Approved Web Paper retirement — 4 October 2026

Issue #137 follows the nine-component adaptation in PR #135, including its
conflict repair. While #135 remains unmerged, the follow-up PR targets its
feature branch; after merge it can synchronize with `main`. Work uses a separate
worktree, test identities and preview ports, preserving existing drafts and data.

Web ordinary authoring offers Glowworm, Alpine and Round Door's eight Scenes
with 28/29/23 components; new stages start as Glowworm outdoors. Paper and V1
are Mobile-only. All Web lists, fixed-version histories, ranking and administrator
queues hide them. Direct links show an availability notice without mounting map
UI. Non-Paper maps containing the nine Paper-exclusive components stay listed but
cannot edit/play. Import/recovery/restore guards preserve the open map; original
browser recovery remains exportable. Historical decorations remain in documents
without Web drawing. Existing paper colors, brand and hand-drawn identity stay.

The client-specific availability policy is independent of shared parsers and
runtime capability lists. API list exclusion is optional and applied before
paging/counts against actual fixed versions. Default API results, Mobile Paper
V1/V2, QR/PIN, grants and receipts remain compatible. Common drawing, compass
pose and spike support are generic modules. Web Paper art and fallback paths are
removed; missing art and retired Pixel use neutral geometry with artwork retry.
The Paper generator retains shared sources and byte-identical Mobile exports.
No database cleanup, migration, snapshot rewrite or automatic conversion occurs.

[Verification records](evidence/2026-10-04-web-paper-retirement/README.md)
separate software/browser/HTTP checks and byte comparisons from native-device
acceptance. No production release or physical sensor result is claimed.
