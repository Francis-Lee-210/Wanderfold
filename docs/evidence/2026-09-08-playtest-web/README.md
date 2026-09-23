# Local playtest panel evidence — 2026-09-08

This evidence covers the Web UI and local API/database integration. The report
shown in screenshots is a **synthetic HTTP UI verification fixture**, explicitly
identified in `http-result-fixture.json`. It is not a simulator playthrough or a
native sensor test. The real mobile snapshot/completion journey remains to connect.

## Observed browser workflow

1. Opened the existing fictional Paper Theatre QA account’s browser-authored map
   at saved revision 4. The panel created a real local 24-hour session and displayed
   its QR, six-digit PIN, revision and expiry.
2. Independently decoded the actual browser JPEG screenshot with jsQR and checked
   exact equality with the displayed link. Its payload passed the restricted
   `swaybound://play/session?token=...` parser. `qr-image-check.json` records only
   non-secret observations; the original screenshot stays in ignored private QA.
3. Reloaded the entire page, reopened the same map/panel and compared the restored
   access with the original: exact equality. Restoration followed owner API reads.
4. Closed the panel, changed the title through the focused editor field and saved
   revision 5. Reopening retained revision 4’s immutable title/hash and displayed
   a newer-draft warning.
5. Resolved the QR capability through actual loopback HTTP, submitted a clearly
   synthetic report (three attempts, 24 seconds, keyboard, no world-input claims),
   then retried it unchanged: HTTP 201 then 200 with the same result identifier.
   The browser displayed one report under **Results for revision 4**.
6. Explicitly confirmed replacement with revision 5. Its results were empty; the
   earlier revision 4 session became revoked and retained its report. Revoked the
   new session too; QR/PIN disappeared. Selecting history showed the old report
   and the revision 5 warning.
7. Inspected the panel at the desktop viewport and 640px breakpoint; it fits a
   620px panel inside the 640px viewport with background scrolling locked. The
   normal viewport was restored.
8. Read-only PostgreSQL corroboration found both sessions revoked with PIN lookup
   released, report counts 0 and 1 respectively, and distinct matching snapshot
   hashes. The old QR token returned HTTP 404. See `version-and-revocation.json`.

## Verification scope

- Automated owner-boundary, credential-lifecycle and model tests cover invalid
  metadata/report identities, map/account isolation, expiry, revoked/replaced
  access, unavailable storage, uncertain creation retry, lost raw response,
  disposal, and identity invalidation before disposal.
- DOM tests cover unsaved-edit creation gating, owner headers, fixed-version result
  provenance, QR/PIN presentation, explicit replacement and keyboard containment.
- Independent QR decoding covers three fictional pixel fixtures plus the actual
  browser image. Physical camera decoding, clipboard integration, native network
  loading and actual game-result upload are not claimed here.
- Full local root verification and the required clean-source dependency check are
  recorded in `SWAYBOUND_EXECUTION_LOG.md`. No remote checks or deployment occurred.

The map remains local at revision 5, title **Paper theatre · newer saved draft**.
No active playtest from this QA remains. The earlier account/editor evidence is
historical; this record documents the deliberate later revision.
