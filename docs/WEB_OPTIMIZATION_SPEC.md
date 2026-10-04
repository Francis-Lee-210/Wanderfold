# Web optimization specification

> Follow-up scope: the owner approved the [account authoring and learning
> plan](WEB_AUTHORING_PLAN.md) on 1 October 2026. This document records the earlier
> #43–#50 iteration. The follow-up changes account authoring, durable versions,
> learning and map capacity; W02 real mail is explicitly deferred by the owner.
> Read the newer plan for those decisions and retain this matrix as historical
> acceptance evidence.

Historical status (27 September 2026): specification for review; that change
edited documentation only. The approved 2 October presentation follow-up is
recorded at the end of this document.

Planning reference: [GitHub Issue #41](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/41).
Baseline inspected: `6128992`, on `docs/41-web-optimization-spec`.
Decision date: 2026-09-27.
Primary owner: Issue #41 author; implementation owners remain unassigned.
Priority: core Web usability first; optional release integrations are separate.
Current delivery: one English specification; no issue publication or assignment.

## Problem Statement

Swaybound already provides a desktop workshop, account-backed Working Drafts,
browser recovery, browser playtesting, phone playtest snapshots and results,
and community publication and moderation. Authors need these capabilities to
be easier to discover and safer to use. Long component lists obscure choices,
the earlier editor's tool shortcuts were easy to miss, map shrinking gives
insufficient context about rejected edits or cropped content, and palette
placement lacks direct dragging onto the canvas. Public and account pages
inherit a desktop minimum width. Dialog and persistence feedback need consistent
treatment.

The account system already uses Better Auth and enforces email verification,
but messages are delivered to a local development inbox. Users must understand
what that verifies and whether real email delivery is available. Administrator
authorization already exists; the interface must explain roles without
replacing server-side enforcement.

The practical goal is to let an author find a component, place it, resize safely,
and save or test the intended revision without losing work or confusing states.
Existing functionality must not be assigned as a new build merely because it
has not been manually demonstrated in this review.

## Solution

Improve the existing workshop with category tabs, keyboard-accessible tool
selection, a resize preview, and component drag placement. Preserve the existing
model, recovery, validation, undo history, and shared game runtime. Make public and account
pages usable on phones while keeping full map authoring desktop-first.

Provide clear account, verification, role, save, playtest, and publication
states. Local captured email remains the default supported mode. Real email
delivery and public deployment are optional extensions, not conditions for
completing the core Web improvements. If enabled, each extension must satisfy
its own acceptance conditions before it is represented as working.

The following distinction controls implementation and acceptance:

| Classification | Meaning |
| --- | --- |
| Core improvement | A required change to the author or visitor experience defined below. |
| Existing invariant | Behavior already implemented that affected changes must preserve; verify it and fix regressions rather than rebuild the feature. |
| Optional extension | External email or public hosting. Neither implementation nor an adapter, provider account, or deployment is required for core completion. |

### Current state and intended change

| Area | Source-inspected baseline | Change required by this spec |
| --- | --- | --- |
| Palette | Component categories are stacked below search; paint-layer buttons already exist. | Category tabs and search across visible authoring choices, separate from paint layers. |
| Tool selection | The earlier editor offered letter-key tool switching. | Labelled keyboard-accessible buttons with a clear active tool; no letter-key tool switching. Preserve clipboard/history shortcuts and focus/input isolation. |
| Resize | Top-left anchored crop; invalid object geometry rejects the transaction; feedback is a global notice. | Preview, identifiable blockers, loss counts, explicit confirmation, and atomic Apply. |
| Placement | Click-to-place and canvas component/group movement already exist. | Palette-to-canvas drag using the same placement rules. |
| Layout/dialogs | A global 760px minimum width affects public/account pages; reload confirmation lacks the shared focus behavior. | Responsive public/account flows and consistent dialog behavior. |
| Persistence/community | Recovery, revision saves, fixed snapshots, results, publication, and review exist. | Clear failure/revision feedback and focused regression coverage. |
| Identity/roles | Better Auth verification and reset use local capture; server-configured admin checks exist. | Clear local account states and role presentation; external delivery remains optional. |

These are source findings, not a claim that every running workflow has passed
current browser or database acceptance.

## User Stories

1. As an author, I want to select an element category, so that I can find components without scrolling through every category.
2. As an author, I want search to cover every category, so that I do not need to guess where an element belongs.
3. As an author, I want search results to identify their categories, so that I can learn the palette organization.
4. As an author, I want switching categories to retain my chosen material and tool, so that browsing does not interrupt editing.
5. As a keyboard user, I want to navigate category tabs and identify the active tab, so that the palette is usable without a mouse.
6. As a keyboard user, I want labelled tool buttons with a clear active state, so that I can choose editing actions without letter-key tool switching.
7. As an author, I want the current tool and its gesture explained, so that I can predict what a canvas action will do.
8. As an author entering text, I want typing to leave the editing tool unchanged, so that naming a level does not trigger commands.
9. As an author, I want a proposed map boundary before resizing, so that I can see the affected area.
10. As an author, I want resize blockers named and located, so that I can correct the relevant component, track, or activation area.
11. As an author, I want the smallest valid dimensions explained, so that I can choose a size that retains my mechanisms.
12. As an author, I want confirmation before nonempty terrain or decorations are cropped, so that shrinking does not silently remove my work.
13. As an author, I want canceling or failing a resize to preserve my map and history, so that exploration is safe.
14. As an author, I want one undo to restore a successful resize, so that I can recover both geometry and cropped content.
15. As an author, I want to drag a component from the palette onto the grid, so that placement feels direct.
16. As an author, I want a snapped footprint and validity feedback while dragging, so that I understand where placement is possible.
17. As an author, I want Escape or dropping outside the canvas to cancel placement, so that abandoned gestures leave no changes.
18. As an author, I want click-to-place to remain available, so that repeated placement does not require repeated dragging.
19. As a visitor, I want to browse and filter community stages on a phone, so that I can discover shared levels away from a desktop.
20. As a visitor, I want a public detail page and fixed Approved Version link to fit my screen, so that I can inspect and share the intended version.
21. As an account user, I want registration, login, verification guidance, and password recovery to work on narrow screens, so that I can manage access from my phone.
22. As a phone visitor opening the workshop, I want an honest desktop-editing explanation, so that I understand the supported authoring experience.
23. As a keyboard user, I want dialogs to manage focus predictably, so that I can complete or cancel an action without reaching the background page.
24. As an author, I want browser recovery and database save statuses distinguished, so that I know where my latest edits are stored.
25. As an author, I want conflicts and failed recovery writes to preserve my work and offer relevant next actions, so that I can recover without silent replacement.
26. As an author, I want edits made during a save to remain visibly unsaved, so that an older acknowledgment cannot misrepresent my current document.
27. As an author, I want current draft and tested revision identities displayed together, so that I do not mistake an old result for a test of new edits.
28. As an author, I want publication to use a fixed Submission, so that later editing cannot change what is reviewed or shared.
29. As a registering user, I want a clear pending-verification state, so that requesting a message does not appear to verify my email.
30. As a user, I want resend, expired-link, invalid-link, and delivery-error recovery, so that a failed verification attempt does not leave me stuck.
31. As a local tester, I want messages identified as local captured mail, so that I do not wait for them in a real inbox.
32. As a user of an optionally enabled external-mail installation, I want real verification and reset messages, so that I can establish email ownership and recover access.
33. As an ordinary author, I want only authorized actions and clear permission feedback, so that moderation functions are not presented as available to me.
34. As a server-configured administrator, I want a visible review entry and role indicator, so that I can find moderation work.
35. As a community participant, I want independent review and server-enforced permissions, so that authors cannot approve their own Submissions or grant themselves administrator access.
36. As a maintainer, I want evidence to identify the tested environment and optional capabilities, so that local checks are not mistaken for external-mail, device, or public-deployment verification.
37. As an author, I want repeated Apply clicks or a completed drag's trailing click to produce at most one edit, so that one gesture does not duplicate work.
38. As an author, I want dropping a new start or exit to move the existing one under the normal placement rules, so that my map never gains a second start or exit.
39. As an author resizing my browser window, I want my draft, selection, and history retained, so that a small-screen warning cannot erase my session.
40. As a maintainer, I want core completion to be independent of external services, so that local users can use the improved application without a mail provider or public host.

## Implementation Decisions

### Scope and baseline

- This work specifies changes; it does not implement them, publish issues,
  assign teammates, deploy services, or send external mail.
- Existing account, community, moderation, persistence, and snapshot modules
  are retained. Their established safeguards are regression requirements.
- Use Working Draft, Level Snapshot, Publication, Submission, Approved Version,
  Author Profile, and Community Report consistently.
- No new level schema or game physics is required. Browser playtesting continues
  to use the shared Dart runtime and accepted deterministic movement decision.
- Browser and account compatibility must preserve V1 imports and immutable
  existing snapshots. Layout changes must not change map identity or geometry.
- The primary seams remain the user-facing workshop/account/community flows.
  Keep geometry and placement validation in the existing editor/contracts
  boundary, ownership and roles in the API, and identity in Better Auth. UI
  previews may explain validation but must not implement different validity
  rules. No database migration or public API change is presumed necessary.
- The labels A–H below identify requirements, not implementation tickets.
  A–G are core improvements and associated invariants; H is optional.

### A. Palette and keyboard-accessible tool selection — core

- Present categories for building blocks/decorations, journey essentials,
  hazards, moving mechanisms, sensor stations, and device experiments. Preserve
  existing component identifiers and definitions; presentation grouping is not
  a schema change. Paint-layer selection remains distinct from category tabs.
- Show the selected category's items instead of stacking all categories.
  Search spans all categories and groups or labels results by category;
  match the displayed names of placeable components and paint materials, without
  exposing internal-only component kinds. Clearing search restores the selected
  category. Include an empty-result state and an explicit clear-search action.
  Selecting a result chooses that material/component through the existing
  selection behavior; merely searching never changes the document.
- Category changes do not place objects, modify the document, change undo
  history, or silently select a different tool/material.
- Tabs support visible focus and selected state. Left/Right moves between tabs,
  Home/End reaches the first/last tab, and Enter/Space activates it. Tab then
  reaches the displayed panel controls. Category navigation must not also nudge
  selected map objects. Remember category choice for the mounted workshop;
  no new persisted preference is required.
- Provide labelled Select, Brush, Line, Rectangle, Fill, Erase and Pan buttons
  with clear active state and normal toolbar keyboard access. Select tools
  through their buttons; letter keys do not switch tools.
- Keep Ctrl/Command + C and Ctrl/Command + V for clipboard commands,
  Ctrl/Command + Z for undo, Ctrl/Command + Shift + Z and Ctrl + Y for redo,
  and arrow-key movement semantics. Keep these commands isolated from text
  entry, composition input, modal interactions, focused palette controls,
  unrelated browser shortcuts and desktop playtest. Custom shortcut remapping
  is excluded.

### B. Safe map resizing — core

- Collect proposed width and height together and preview them before Apply.
  Preserve the top-left anchor and current contract limits of 16–128 columns
  and 12–64 rows. This change does not expand those budgets.
- Show the proposed boundary on the map. Identify components, tracks, and
  activation areas that would be invalid; include readable names, locations,
  and a way to focus/highlight them. Report valid minimum dimensions for the
  retained objects, including their complete track footprints and travelling
  activation areas, while distinguishing other validation failures. This minimum
  preserves structural objects, not terrain or decorations outside the boundary.
  Do not suggest that it proves the level remains playable.
- Do not automatically delete, move, truncate, or disconnect mechanisms.
  Block Apply when structural validation fails, with actionable explanations.
- Count nonempty cells to be removed separately for terrain, rear decoration,
  and front decoration. Require explicit confirmation when any would be lost.
  Empty-only cropping and expansion do not need a destructive-content warning.
- Use a staged flow: edit dimensions → preview → resolve blockers or confirm
  losses → Apply. Changing a field or blurring it never resizes the map. Blocked
  dimensions keep their entered values so the user can correct them; cancel
  restores the displayed committed dimensions. Applying unchanged dimensions
  is a no-op, and repeated activation cannot commit the same resize twice.
- Preview and cancellation do not mutate the document or history. On Apply,
  revalidate against the current document; an intervening edit invalidates an
  earlier preview/confirmation. Failure preserves the existing state.
- Successful resizing is one model transaction and one undo step. Undo restores
  the original dimensions and cropped content; redo reproduces the confirmed
  result. Preview/cancel do not mark the document dirty; a changed resize follows
  existing save tracking and browser recovery and does not auto-save to the API.

### C. Palette-to-canvas component dragging — core

- Add dragging for component prefabs, preserving click-to-place and existing
  component/group movement. Terrain and decoration painting remain brush-based.
- Preview the entire snapped footprint under current canvas zoom and pan.
  Indicate valid and invalid destinations with text or symbols as well as color.
  Explain occupancy, bounds, or other placement failures using existing rules.
- A valid drop invokes normal placement exactly once. Ordinary components are
  created; an existing traveller start or exit is moved with its identity retained,
  just as with click placement. A changed document produces one undo step; a
  no-op produces none. Default tracks, channel bindings, activation areas, and
  occupancy/size limits follow the same rules as click placement. Validate the
  complete generated component, not just the visible body rectangle.
- Completing a drag must not trigger a second placement through a trailing
  click. Ending the gesture leaves no drag capture/preview active. Canvas
  auto-pan during palette dragging is not required; drop targets use the current
  viewport. Keep the selected component available for subsequent placement.
- Escape, pointer cancellation, loss of the gesture, and release outside the
  canvas cancel without changing the document. Invalid drops leave no history
  entry. Revalidate at drop time, not only during preview.
- Dragging is an additional input path, not the only way to place a component.
  File dragging/import and touch-first mobile authoring are excluded.

### D. Responsive pages and dialogs — core

- Remove the global desktop-width constraint from community and account flows.
  Scope workshop layout requirements to the workshop itself.
- Public listing, filters, author/detail pages, account forms, and verification
  and recovery states must work at phone widths without document-level
  horizontal scrolling or inaccessible actions. Long text and version links
  must wrap or use a contained control.
- Full authoring remains desktop-first. At unsupported widths show guidance and
  navigation to supported pages without discarding an open Working Draft.
  Resizing the browser must not remount or reset the editor model, selection,
  or history. Export and recovery guidance remain reachable; any navigation uses
  the existing leave guard. Confirm and record the supported authoring breakpoint
  with browser evidence; this spec does not infer it from the old global width.
- Reuse the established modal behavior for reload/discard and other affected
  dialogs: accessible name, sensible initial focus, contained Tab navigation,
  inert background, permitted Escape cancellation, and restored trigger focus
  or a logical fallback after close. Communicate busy states explicitly.

### E. Recovery, revision, and community clarity — core

- Distinguish browser recovery, database save, playable validation, phone
  playtest, and publication status. No single success message implies all five.
- Make recovery-write failures visible when opening playtest/publication panels;
  do not suppress a failed flush. A recovery failure does not itself erase or
  invalidate an acknowledged database revision. Allow inspection of existing
  results/history with a persistent warning. A new snapshot or Submission still
  requires a clean, non-conflicting, acknowledged revision and valid session.
  Preserve explicit idempotent retries of an earlier uncertain request against
  its original revision; never retarget that retry to newer edits. Keep export
  and recovery retry available when the panel closes.
- Preserve owner/project isolation, multi-tab protection, edits made during
  saves, conflict recovery, and explicit confirmation before replacement.
- Display tested revision versus current draft revision and keep reports tied
  to the original Level Snapshot. Describe completion as a client report, not
  verified hardware operation, guaranteed solvability, or anti-cheat evidence.
- Retain anonymous browsing, filters, fixed-version details, author management,
  independent review, Community Reports, and visibility controls. Changes must
  not make a mutable Working Draft replace an Approved Version.

### F. Accounts and mail modes — core behavior; optional external delivery

- Keep Better Auth for identity, tokens, password reset, and sessions. No
  replacement authentication system or bypass of email verification is planned.
- Local capture remains a supported default. Clearly state that no external
  email is sent, and that the local inbox is for development/testing. This
  proves the verification workflow, not real mailbox ownership.
- Distinguish pending verification, send request accepted, confirmed verification,
  expired/invalid link, temporary failure, and authenticated session states.
  A query-string flag or button press alone must not establish verification.
- Registration does not establish an authenticated session. A successful
  verification callback may guide the user to sign in, but protected access
  still depends on the authoritative session and verified user state. Opening
  another tab or reloading the return page must not manufacture a success state.
- Provide resend busy/cooldown feedback consistent with server limits, actionable
  retry guidance, and a way back to login or recovery. Preserve non-enumerating
  responses where account existence is intentionally undisclosed.
- Keep one send request in flight per form; preserve the entered address after
  failure. For a rate-limited response, use a server-provided retry time when
  available; otherwise show a retry-later message rather than an invented timer.
  Do not automatically loop sends after network errors or assume an ambiguous
  response means that no message was queued.
- Keep the current one-hour verification-token policy unless separately revised.
  Verification and reset errors must not expose tokens or internal service errors.
- Optional external delivery only: if enabled later, use the existing Better Auth mail
  callbacks through a configurable delivery boundary. Do not bind this spec to
  a vendor, purchased domain, account, or provider-specific API.
- External mode must not display local inbox links or silently fall back to
  local capture after delivery failure. Keep credentials server-side, verify
  callback origins, and distinguish provider acceptance from actual delivery.
- The delivery interface, mode configuration, and provider wiring in these
  optional requirements need not be implemented for the core local release.
- Password reset must retain token validation and existing session-revocation
  semantics. Local and optional external modes share the same security rules.

### G. Ordinary authors and administrators — core regression and clarity

- Ordinary accounts remain authors; administrator status comes from trusted
  server configuration, not registration input or client state.
- Display administrator identity and review navigation when authorized. An
  administrator retains ordinary author capabilities but cannot review their
  own Submissions or bypass the existing self-moderation restrictions.
- The server independently rejects unauthorized moderation requests, including
  direct requests made without the UI. Expired sessions and permission changes
  must not leave usable privileged actions based on stale client state.
- Preserve owner isolation and private report visibility. No role-management,
  administrator invitation, or general account-management console is included.

| Actor | Permitted behavior | Required boundary |
| --- | --- | --- |
| Anonymous visitor | Browse accessible Approved Versions and public Author Profiles; use the local sketchbook. | No account drafts, private reports/results, submissions, or moderation access. |
| Registered but unverified user | Verify or recover the account; use anonymous capabilities. | Cannot obtain protected author access by bypassing the form. |
| Verified author | Manage own drafts/publications, submit versions, and file/view own Community Reports. | Cannot inspect another author's private data or moderate. |
| Server-configured administrator | Author capabilities plus permitted review and community moderation. | Cannot self-review or handle moderation forbidden by the existing conflict rules; admin does not imply unrestricted access to all private account data. |

Retain server-configuration/restart semantics for administrator assignment. No
live role editor or new privilege-escalation path is introduced. Refresh or reject
stale UI state when a session/permission check reports a change; the server is
always authoritative, including while the interface has not refreshed yet.

### H. Optional final-release capabilities

External email and public deployment are independent opt-in capabilities. Neither
is mandatory for core completion, and neither is implicitly authorized here.

| Optional capability | Prerequisites if selected | Required evidence before claiming it works |
| --- | --- | --- |
| External verification/reset email | Chosen delivery service, sender identity, server configuration, and recipient-accessible callback URLs | Real recipient receives both message types; valid links complete the intended action; invalid/expired links and failed delivery recover safely; local capture is not presented as external delivery |
| Public Web/API/database deployment | Separately agreed hosting, persistent database, HTTPS origins, and runtime configuration | Public access, appropriate cookies/origins, migration and restart persistence, and the selected phone playtest route over an external network |

A local release may mark both capabilities “Not enabled — optional” and still
meet this specification's core acceptance criteria. Do not require a provider,
cloud account, or real inbox to run the normal local test suite. If an optional
capability is selected but fails its checks, report it as incomplete rather than
weakening its criteria or blocking unrelated core improvements.

## Testing Decisions

### Primary seam

Use observable user journeys in a real browser as the primary acceptance
boundary. Reuse existing React interaction tests and controllable API/storage
adapters for deterministic failures. Use existing editor-model tests for atomic
transactions and API integration tests for authorization and identity. Do not
introduce a second game engine, duplicate business logic, or assert internal
React state instead of behavior.

Existing prior art includes the workshop interaction suite, browser/remote draft
and persistence suites, account-gate and application lifecycle suites, publication
and playtest panel suites, and PostgreSQL authentication/publication integration
tests. These are retained and extended only where behavior changes or gaps exist.

Keep one main browser journey: create a Working Draft → find/place components →
resize → save → open browser playtest → inspect/create a saved phone snapshot →
submit → review from a second authorized account → view the Approved Version.
Use a fresh test owner and an independent moderator. Derive assertions from
visible states and real persisted revision identity. Fault injection belongs in
the existing controllable seams; a stubbed phone result must never be described
as a physical-phone completion. API requests verify permissions the UI cannot
establish by merely hiding buttons.

### Requirement coverage

| Requirements | User stories | Acceptance scenarios |
| --- | --- | --- |
| A: palette and keyboard-accessible tool selection | 1–8 | W01, W02 |
| B: safe resizing | 9–14, 37 | W03–W05 |
| C: component dragging | 15–18, 37–38 | W06 |
| D: responsive pages/dialogs | 19–23, 39 | W07, W08 |
| E: persistence/version clarity | 24–28 | W09–W11 |
| F: local account behavior | 29–31 | W12, W13 |
| G: author/admin boundaries | 33–35 | W14 |
| H: optional capabilities | 32, 36, 40 | O01, O02 and core completion without either enabled |

### Core acceptance scenarios

| ID | Scenario and expected result |
| --- | --- |
| W01 | Change category; search component and material names across categories, including empty results; clear search; navigate and activate tabs by keyboard. Selected map objects never move as a side effect, category/tool remain clear, and document/history stay unchanged until an actual edit. |
| W02 | Select every tool by clicking and by keyboard access to the toolbar; verify the focused and active states. V/B/L/R/F/E/H do not switch tools. Verify Ctrl/Command + C/V/Z, Ctrl/Command + Shift + Z and Ctrl + Y retain copy, paste, undo and redo behavior. Text/composition input, focused palette navigation, modal interaction, unrelated browser shortcuts, and desktop gameplay do not trigger workshop commands. |
| W03 | Preview a shrink crossing a component, full track footprint, and travelling activation area; each blocker can be located, Apply is blocked, and document/history/dirty state remain unchanged. Suggested minimum dimensions must pass structural bounds validation. |
| W04 | Preview a valid shrink removing known nonempty cells from all layers; per-layer counts match the fixture. Cancel preserves everything; confirmed Apply is one edit; one undo and redo restore the exact respective documents. |
| W05 | Expand a map, use contract minimum/maximum dimensions, reject invalid dimensions, Apply an unchanged size, double-activate Apply, and edit after confirmation. Invalid/no-op actions add no history; stale confirmation cannot commit; a changed valid resize commits once. |
| W06 | Drag a multi-cell and a sensor/track component under different zoom/pan states. Invalid generated geometry rejects the whole edit; trailing click causes no second placement. Dropping an existing start/exit moves its original identity. Cancel/outside release changes nothing; click placement and group movement still work. |
| W07 | At 360, 390, and 768 CSS-pixel widths, use public browsing, filters, details, and account flows without page overflow or obscured actions; check desktop authoring at 1280 and 1440 widths. These are proposed acceptance viewports, not measured performance claims. |
| W08 | Complete and cancel reload/discard by keyboard; Tab and Shift+Tab remain inside, background controls are inactive, busy behavior is clear, and focus returns logically after close. Cancel preserves edits; closing does not leak Escape into a canvas action. |
| W09 | Force storage failure, save failure, revision conflict, late responses after account change, and uncertain submission responses. Recovery warnings remain visible during history inspection; new captures require a clean acknowledged revision; explicit retries retain their original revision/request. Old save responses cannot clear newer edits. |
| W10 | Save a draft, create a playable snapshot, then edit/save again; results remain attached to the tested version, with current and tested identities distinguished. |
| W11 | Submit a fixed revision, review from another authorized account, open the Approved Version, then modify the draft; the public version remains unchanged. Exercise rejection, resubmission, report, and visibility paths. |
| W12 | Register locally, attempt protected access before verification, process a captured link, and sign in. A manually entered success query cannot verify a user. Exercise invalid/expired links, send failure, rate limits, double-click resend, and a separate-tab return; local mode never claims external delivery. |
| W13 | Request and complete password recovery; invalid/expired reset tokens fail, retry guidance preserves appropriate input, non-enumerating responses stay generic, and existing session-revocation behavior is preserved. |
| W14 | Check the actor matrix through visible navigation and direct API calls. An ordinary author cannot moderate or read another owner's private data. An administrator can review another author's submission but cannot self-review or bypass existing report/visibility conflict rules. Expired or rejected sessions do not retain usable privileges. |

W07 also covers an open dirty draft when the viewport crosses the implemented
authoring breakpoint: the warning does not reset selection/history/content,
export remains reachable, and returning to desktop restores the editing session.
Check long titles/links, empty/error states, and 200% browser zoom for public and
account pages. Record the actual breakpoint and browser dimensions in evidence.

Browser coverage must include a Chromium browser and Safari/WebKit behavior for
the affected layout, focus, and pointer flows; record actual versions and limits.
An automated WebKit run must be identified as such, not described as device Safari.
Mobile browser layout checks do not prove physical-sensor behavior. A real phone
snapshot/result check should be recorded when validating that existing cross-end
capability, using an explicitly reachable local service if available; public
hosting is not a prerequisite. Unrun device checks remain unverified.

### Optional acceptance scenarios

| ID | When applicable | Expected result |
| --- | --- | --- |
| O01 | External email is separately selected for implementation. | Receive verification and reset messages in a real test mailbox, complete each flow through a reachable callback, and verify failure/expiry handling. No local-inbox links, secrets, tokens, or false delivery claims appear. Provider configuration and sender setup are prerequisites for this optional scenario only. |
| O02 | Public deployment is separately selected. | Complete the deployment evidence listed in H, including a real external-network phone route. A hosted frontend alone is not proof that API/database or phone access works. |

No selected capability: record “Not enabled — optional”, not Pass or Fail.
Selected but not exercised: record “Not run”, with its dependency and reason.
Missing O01/O02 does not prevent A–G from being accepted.

### Performance and evidence

Use representative and maximum-supported valid map fixtures. Record hardware,
browser, map dimensions/object counts, build identity, measurement procedure,
and response/frame observations for paint, category changes, drag preview,
resize, undo, and preview opening. Establish numeric budgets from the measured
baseline before performance implementation; none are claimed as measured here.
Investigate reproducible regressions and sustained interaction stalls. Do not
raise map limits without new budget evidence.

Capture a before/after sample using the same fixtures, browser, hardware, build
mode, and warm-up procedure. Set and record the applicable response/frame budgets
before performance implementation; the owner/reviewer must accept them before
claiming performance acceptance. Missing measurements are an evidence gap, not
proof of a performance bug. Maximum fixtures must be contract-valid: do not assume
every independent limit can be combined into one valid map.

Run the documented Web lint, typecheck, test, and production-build commands for
implementation changes. Run the API/database suites for account, mail, or role
changes and the shared-runtime checks when that boundary is affected. Final
implementation checks must follow the root and affected-app documentation.
This document does not mark any future acceptance scenario as passed.

### Completion rules

- This planning deliverable is complete when the specification has been reviewed;
  it does not depend on publishing implementation issues or completing features.
- The later core implementation is accepted when A–G meet their mapped W01–W14
  scenarios, relevant repository checks pass, browser evidence is recorded, and
  any applicable performance budgets are verified. Existing invariants must pass
  regressions; their presence alone is not new-feature delivery.
- Each evidence record identifies source revision, environment, scenario,
  observed result, and Pass/Fail/Not run. An unrun required core check remains
  outstanding; it cannot be silently replaced by a lower-level test.
- Phone/sensor and public-network evidence are reported separately. A core Web
  acceptance result is not a claim of full mobile or course-project completion.
- Provider/domain/hosting setup, a generic outbound-mail abstraction, and O01/O02
  are excluded from core completion unless separately selected. No future issue
  decomposition may silently turn these optional extensions into prerequisites.

## Out of Scope

- Product implementation, commits, pushes, PR creation, or issue publication as
  part of this specification-writing task.
- Creating the later assignment/ticket breakdown before the owner requests it.
- Mandatory external email, public hosting, domain purchase, or cloud resources.
- A complete hosting architecture or a committed email provider choice.
- Mobile-browser map authoring, arbitrary file drag import, shortcut remapping,
  unlimited maps, or automatic deletion/movement of resize blockers.
- Rebuilding existing community/authentication systems, adding a role-management
  console, or implementing separate TypeScript physics.
- Reworking mobile campaign content, real-time multiplayer, commerce, arbitrary
  user scripts/assets, competitive leaderboards, or anti-cheat claims.

## Further Notes

### Scope authority and requirement conflict

The owner confirmed responsive public/account pages with desktop-first authoring;
browser-journey acceptance; category tabs; safe shrink behavior; component drag
placement; Better Auth continuity; and server-configured administrators.

External email and public deployment are optional under the owner's approved
scope. This differs from the older implementation guide's “Mandatory Course
Delivery Gates” and the master plan's public-release conditions. This document
records the current owner-requested product scope; it does not amend those
historical documents or establish a waiver of official course rules.
Latest official course requirements were not checked in this task. If a current
official requirement makes public deployment mandatory, surface that conflict
and follow the official requirement for assessed delivery.

### Baseline and verification boundaries

Source inspection found existing shortcut handling, canvas component movement,
atomic resize validation, local captured verification mail, backend email checks,
server-configured administrator roles, and self-review prevention. These facts
support the baseline; they do not prove the running environment is configured
correctly or that optional services have been enabled.

Earlier in this conversation, `npm run test --workspace @journalocracy/web`
passed 21 files and 136 tests. That run preceded this specification branch's
final documentation change and is historical evidence only. It is not a new
browser, integration, build, or final-release acceptance result.

The expanded Swaybound master plan supplies the authoring and publication goals;
the root domain glossary supplies terminology; the accepted deterministic
movement ADR governs the shared runtime. The first-release MVP remains historical
scope and must not be used to remove already implemented community functionality.

Issue #41's online body/comments and current label vocabulary were not verified.
Publication and assignment remain outside this task. This specification creates
no implementation tickets and does not claim the planning issue is closed.

## Restrained presentation follow-up — 2 October 2026

The owner approved implementation of the Paper Workshop Web design audit.
This follow-up retains Swaybound branding, paper backgrounds and Georgia
headings, with system-font body text and controls. It changes presentation and
local UI state; API contracts, map formats, recovery/save protocols, direct
project links and the shared game runtime remain the existing boundaries.
Implementation starts from `f9633a8` in `feat/paper-workshop-ui`, in a separate
worktree so concurrent material-icon and renderer changes remain independent.

### Shared presentation

Use paper `#F0E6D2`, surface `#FFF9ED`, ink `#223C42`, muted text `#526864`,
accent `#5C8B7A` and error `#AA5250`. Root CSS variables own these values,
control height, border and corner radius. Accent green marks borders and
selection; normal text uses ink or the contrasting muted token. Controls use
14px type, explanations and metadata at least 12px. Disabled controls retain
readable text. Keyboard focus is visible on interactive controls, and opening
an account, collection or editor view moves focus into that view without
stealing it on save or session refresh.

Public navigation consistently offers My stages, Community, Learn and account
access. Author and moderator links use the supplied server identity; public
Learn remains independent of account/API loading. Success feedback uses
`role="status"`; actionable failures retain `role="alert"` and retry/export
controls. Technical identifiers and hashes are secondary details.

### Editor and collection

My stages uses a compact heading and creation row. Previous browser work keeps
a visible summary with explicitly expanded recovery actions. Project actions,
the title/action row and editing toolbar fit within 144 CSS pixels at
1280×720. Save draft, Play here and Saved Versions stay visible; File, Share
and Help use keyboard-accessible groups.

At 1100px and above, the palette, canvas and details occupy three columns.
Between 900px and 1099px, Palette and Details share a switchable sidebar.
Selecting a scene component opens Details; clicking an already selected
component can also return to Details. Both panels and the canvas stay mounted;
hidden panels are inert. Switching retains pending input, palette search,
selection, camera and undo history. Below 900px, the editor shows its desktop
requirement with guarded navigation, save state, Save draft and Export JSON.

Authoring checks stay at the top of Details, with the complete issue count and
issue navigation. Selected component properties precede collapsed Map size.
Boundary editing expands Map size. Invalid numbers remain visible, with an
inline range/integer explanation and `aria-invalid`; Escape deliberately
restores the current value. Toolbar and form keyboard events remain isolated
from map shortcuts.

### Pages, help and dialogs

Account forms share field labels, password visibility controls and hints;
phones use one column. Community, author and moderation pages use compact
headings, aligned filters and named status/result rows. Permission distinctions
and independent review remain enforced by their existing account/API paths.

On phones, Learn opens the current article with Browse chapters collapsed.
Selecting a chapter closes the index, retains the stable chapter hash, and
focuses/scrolls to the article. Reading width and illustration height are
bounded. Contextual hints portal out of clipped panels, or into a native
dialog's top layer, and reposition on scroll/resize. Help still pauses/releases
desktop input and requires explicit Resume.

Saved Versions opens with history and a selected fixed preview; the named
capture form is optional. Loading, empty history, unsaved edits and failed
requests have explicit explanations. A selected version's player identifies
its source as Saved Version. Phone playtests show saved prerequisites and
fixed-version results compactly; Return to editor to save closes the panel
without silently saving. Publication identifies the author-profile prerequisite
and next step while retaining fixed submissions and review history. Desktop
playtesting removes the sensor column when the map has no relevant mechanism.
Dialog headers and close controls remain above independently scrolling content;
help panels stay below those headers.

### Verification and evidence

The follow-up browser matrix uses fictional transport fixtures and separate
browser contexts for visitors, authors and moderators. It covers 1440×900,
1280×720, 1024×768, 900×600, the 899px boundary, and 360/390px phones. A
1024×576 CSS viewport at device scale 1.25 models the layout of a 1280×720
window at 125% zoom; this is recorded as emulation, not a browser-chrome zoom
command. A separate native Chrome check at 125% verifies primary controls,
dialog scrolling and focus return, then restores the default zoom. Matching
before screenshots use unchanged `f9633a8` Web source and the same fixture data.

Run `npm run test:ui-polish --workspace @journalocracy/web`, plus the existing
responsive, dialog, password, Learn and project-navigation browser scripts.
The UI matrix checks actual geometry, rendered text contrast, control reach,
sidebar state retention, version history/preview/capture retry, profile steps,
empty/loading/error/success states and role navigation. Existing unit/browser
regressions retain save-during-edit, conflicts, recovery failures, guarded
navigation, version identity and undo/redo coverage. Run Web lint, typecheck,
test and build before delivery. Actual outcomes, screenshots and coverage
limits are in [the follow-up evidence](evidence/2026-10-02-web-ui-polish/README.md).

### Local integration with material design — 2 October 2026

The owner requested integration after the separate UI worktree displayed its
older material palette. The team checkout now combines UI commit `c421de1`
and its final four local edits with the material SVGs, Paper Theatre artwork
and attachment behavior on current main `0b97535`. The shared-base merges in
Workshop and Learn preserve both sets of changes. Full project checks and the
Chromium/WebKit UI, icon, light-runtime and existing browser regressions pass.
Ports 5173 and 5198 now serve this same team source; 5198 retains fictional
transport data. The original UI worktree is preserved, and the integrated work
remains local on `fix/material-ui-integration`. Source hashes, preservation
checks, screenshots and acceptance boundaries are in
[the integration evidence](evidence/2026-10-02-ui-material-integration/README.md).

## Wanderfold Web identity — 3 October 2026

The owner approved **Wanderfold · Workshop** as the current Web name. This
supersedes the visible Swaybound/Paper Workshop name in the presentation
follow-up above; earlier names remain in historical evidence. Implementation
starts from current main `29b2f2e`, carrying the compact UI commit `c421de1`
as its own prior commit. The campaign story added by PR #111 supplies the
picture-book journey: a student enters a book, gathers colours along the way,
and returns to fill blank pages with their own story. Web expression stays
light, through the brand and account introduction rather than new narrative
screens or gameplay.

Use a static two-page folded book silhouette with a central fold, subtly
suggesting W. Dark ink frames the pages and blue `#3D8794` accents one edge.
`Brand` is the shared source of the visible name, Workshop subtitle and mark
for ordinary headers, the editor and contextual help. The same editable Web
mark supplies the SVG favicon, 32px PNG and 180px touch icon through the
existing deterministic brand generator and drift check. The mobile icon
master and generated mobile assets stay separate.

Keep the existing paper, panel, ink, muted and green tokens; blue belongs only
to the graphic. Keep Georgia brand/headings and system sans-serif body and
controls. Controls remain 14px, auxiliary text at least 12px, and prose stays
left aligned. Keep existing semantic error/success colours, keyboard focus
and compact editor/collection geometry. No fonts or animation dependencies
are added.

The account page keeps guidance on the left and the form on the right, stacking
on narrow screens. Its heading reads **A blank page. A world of your own.**
with the first sentence on its own line. Its supporting copy reads **Build a
stage with paths, light and colour. Try it, refine it, and share it.** All
signed-in navigation and action names remain functional: My stages, Community,
Learn, save, versions, publish and errors directly explain what happens.

Update metadata, accessible brand names and generated download defaults with
the public name. Preserve user titles, theme names, historical content,
package identifiers, storage keys, session events, API headers, public API and
map/save formats. Integration with deployment PR #110 must preserve its
local/production mail guidance, same-origin production requests and hashed
runtime asset loading. This change does not enable mail or deploy a service.

Verification uses unchanged compact-UI source and the same fictional fixture
for matching before/after images. Chromium and WebKit cover account access,
collection, editor, versions, community and Learn at 1440, 1280, 1024, 900,
899, 390 and 360px. Keep the first card visible at 1280×720 and editor primary
controls reachable. Check no added horizontal overflow, text contrast/focus,
save recovery, dialog behavior and 16/32px mark readability. Actual commands,
results and deployment integration scope are recorded in
[the brand evidence](evidence/2026-10-03-wanderfold-web-brand/README.md).

## Wanderfold desktop follow-up — 3 October 2026

The approved follow-up starts from `0e642bd` and keeps the paper palette,
Georgia headings, system-font controls and folded-book identity. Phone
navigation and page layouts are outside this change; an already-open desktop
dialog only needs to remain usable when narrowed. No dependency, font,
animation, gameplay, public API or map/save-format change is introduced.

Authoring checks show Ready in ink with an aria-hidden green check. Unresolved
issue counts retain the error colour and the existing issue-selection flow.
Supporting text remains at least 12px. Ready means structural checks pass,
not that a stage has been proved solvable.

Saved Versions focuses its title on entry rather than automatically showing
the Help hint. The shared modal hook accepts an optional initial-focus target;
other callers retain their existing defaults. Visible hints follow their
trigger even when asynchronous content changes a centred dialog's position,
with the existing 8px spacing, viewport avoidance and native-dialog portal
rules. Position tracking stops when the hint hides or unmounts. Keyboard events
from a nested native player remain owned by that player. Play here explicitly
establishes the return-focus target for pointer launches, including WebKit;
closing the player returns focus to that launcher.

The version dialog keeps a fixed header and selected-version action footer
around its independently scrolling body. The footer names the selected copy
and provides Play here, Restore to draft and Duplicate level through one
stable player instance. Initial loading or no selection hides the footer;
refreshes preserve the target and existing disabled states. Restore replaces
the normal actions with the existing confirmation and backup/discard choices,
focuses Cancel and returns focus to Restore on cancellation. Write guards,
session invalidation and durable request IDs retain their current behaviour.
Failed actions bring their existing error explanation into view.

Chromium and WebKit acceptance covers 1440×900, 1280×720, 1024×768,
900×600 and the 1024×576 layout corresponding to a 1280×720 window at
125% zoom. Check normal/confirmation action visibility, long names/notes,
capture form expansion, loading/failure/retry, unsaved-edit protection,
session loss and nested-player focus/Tab/Escape. Existing responsive checks
provide narrow-screen regression evidence. Matching before/after screenshots
and actual commands/results belong in the
[follow-up evidence](evidence/2026-10-03-wanderfold-desktop-polish/README.md).

## Authoring usability follow-up — 4 October 2026

This follow-up implements the approved findings in the
[Web product audit](evidence/2026-10-04-web-product-audit/README.md), preserving
the paper surfaces, green actions, current typography and existing authoring
capabilities. It starts from team main `64cbb61`, with the separately reviewed
shared-theme mechanism work retained. The following decisions describe the
palette and appearance previews; they do not change map rules or publication
identity.

### Palette hierarchy

Keep the compact, bordered **Theme and scene** button with an expand/collapse
indicator, compatibility status, **Search palette** and the category tabs above
an independently scrolling material list. Put categories in one horizontally
scrolling row so their labels remain available without consuming several rows
of a short window. The
Theme/Scene selectors, scene illustration, explanation and theme-specific
example/adoption actions sit directly below the button in a disclosure that
starts closed. Allocate its height within the palette and let
its contents scroll. Reserve a visible material area; when expanded controls
need more room in a shorter window, let that control group scroll separately
so search and categories remain reachable.
Expanding it retains the current selection and does not apply a theme
change. The existing theme-change confirmation still owns Apply/Cancel and
the single undoable change. Search continues across categories, and the
category tabs keep their roving keyboard navigation, labels and item counts.
Scroll the focused tab fully into view so its complete label remains visible
before Enter or Space activates it.
Placement sizing, drag placement and theme compatibility remain available.

The wide editor keeps both side panels. The existing combined Palette/Details
layout and the below-900px desktop guidance retain their current behavior;
folding Theme/Scene does not unmount the editor or discard its draft, focus,
selection or history. These changes use a separate scoped palette stylesheet.

### Scene illustrations and saved-stage cards

Use the existing canvas renderer, painted atlases and scene/background mapping
for both preview surfaces. The new-stage form shows the selected scene before
Create. The palette shows the same illustration when **Theme and scene** is
expanded. These illustrations use a small 32 × 18 display-only sheet to show
the appearance; they do not alter the actual creation defaults of 32 × 18,
or Alpine's 32 × 64 with its extending mountain background. Changing the title
or searching materials does not recreate an unchanged scene illustration.
On desktop the compact **Scene appearance** illustration sits beside the
creation fields, retaining the recovery summary and the first card in a
1280 × 720 viewport. Narrow creation forms stack it below the selectors.
Small scene illustrations render at a logical artwork size before scaling
down, so the illustration does not become a structural map overview.

A saved-stage card displays the complete saved map and its actual Theme/Scene,
revision, title and saved time. It fits the whole map with a small inset;
extreme sizes use the existing structural renderer and the explicit **Whole
map overview** caption. The card never crops to the traveller start or claims
the overview includes detailed scenery. V1 documents are upgraded only for
drawing and remain labeled **Legacy map**. A legacy themed V2 map without a
Scene keeps **Legacy appearance**; previewing it does not adopt new scene or
background metadata. Runtime overlays, editor grids, selection and signal
lines are omitted from these static illustrations.

### Saved preview consistency, lifetime and failures

Read documents lazily through the existing owner-bound draft GET and its
schema/content-hash validation. List summaries cannot provide appearance,
and browser recovery drafts cannot provide the saved-card picture. Cache
validated documents in memory under account, draft ID, revision and content
hash, with at most two reads in flight and a 20-record LRU bound. Near-viewport
cards load on demand; cards leaving that region release their local document
and canvas. Retain the existing shared artwork-loader caches separately.

Alpine's shared mountain images keep their existing 24MB budget. Unfinished
static Alpine illustrations paint in sequence and wait for their requested
modules to be decoded. A read-only readiness query does not change the LRU.
Once complete, each canvas is a snapshot and stops subscribing to module
changes; later cache eviction cannot redraw completed cards or cause several
visible Scenes to evict and reload each other indefinitely. A geometry change
requests a new snapshot, and leaving/unmounting cancels queued or active work.
This display scheduler does not alter gameplay painting or asset-cache limits.

Refresh, archive-collection changes, access loss and unmount invalidate pending
reads and clear this private document cache. Late replies cannot restore an
old account/collection image. A GET that returns a valid newer revision updates
the card's image and metadata together; it does not pair an old title or Scene
with a new picture. An archive move removes the card from the wrong collection.
Older revisions, equal-revision/hash mismatches and failed validation are
rejected. Existing unit cases cover these races and the abort-ignoring reader.

Read failures show **Retry saved preview**. Atlas or canvas failures show
**Retry artwork preview** in the same reserved space. Both retries preserve
the surrounding Create/Open/Archive actions. A stale illustration stays hidden
while its replacement loads. These are display failures, with no new blocking
save or creation step. No HTTP route, public API, database schema, wire format,
pack ID, content hash, Saved Version or published snapshot is changed; no new
assets or dependencies are introduced.

### Preview acceptance

Focused React/cache/renderer tests cover palette disclosure and keyboard
search, scene identity, aspect-ratio fitting, cache reuse/concurrency, revision
advancement, archive/access invalidation, stale callbacks and recoverable
failures, including several Alpine thumbnails sharing a cache and stopping
after module eviction. The existing theme-authoring browser harness now supports
`THEME_AUTHORING_PREVIEWS_ONLY=1`. It uses an ephemeral Vite origin and fictional
owner-bound in-memory transport, without contacting the user's port 5173,
account service or database. Chromium and WebKit cover all eight creation
scenes and saved-scene labels, wide/tall 1024-tile maps, a newer GET revision,
GET/hash failure retries and artwork failure/retry. It observes actual canvas
pixels and image draws without changing renderer arguments or app state.
The regular theme harness explicitly expands the new Theme/Scene and Advanced
disclosures and uses the Play menu's **On this computer** action.

Actual reports, source hashes and images belong under
`docs/evidence/2026-10-04-web-authoring-usability/previews/`. Browser previews
prove display and fictional transport behavior only; real database save/share
flows, physical phone sensors and production deployment require their own
acceptance evidence.

The final Chromium/WebKit preview run passed **6/6 journeys**, including all
eight Scene choices per engine, 13 saved cards per engine and geometry checks
that the illustration/fallback fits its form and does not cover a control.
Four completed Alpine Scene canvases retained unchanged paint counts across
12 idle frames after cycling their bounded shared cache. Actual commands,
pixel/source hashes, failure investigations and images are in the
[preview evidence](evidence/2026-10-04-web-authoring-usability/previews/README.md).
