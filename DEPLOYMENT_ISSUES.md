# Deployment Acceptance Feedback

Recorded on 3 October 2026 from the owner's feedback after the first public
deployment of [Wanderfold](https://wanderfold.app).

This document records acceptance feedback and its evidence boundaries. The
deployment checkpoint and broader verification status are documented in
[GUIDE.md](GUIDE.md).

## Owner-reported acceptance feedback — Phone playtest

**Result:** The owner reports that Phone playtest works normally on their
iPhone.

This is user-reported manual test evidence. It does not separately establish
coverage of every QR/PIN entry path, network condition, snapshot/hash check,
result synchronization, or other existing feature. Those checks retain their
individual verification status in the deployment plan.

## Additional owner-reported acceptance feedback — Account email

On 3 October 2026, the owner reported that password recovery and email resend
passed. These are user-reported manual results. Email replacement, expired-link
handling and provider failure/retry acceptance are not established by that report.

The owner subsequently reported successful email replacement and sign-in with
the replacement address. Live browser inspection confirmed the new address was
verified, the username was retained, both existing stages had unchanged
revisions, and the same fixed Saved Version and previous phone result remained
accessible. This does not establish every expired-link, old-session or
old-address rejection case. See the
[dated acceptance evidence](docs/evidence/2026-10-03-deployment/README.md#live-email-replacement-and-retained-owner-data).

The separate username-only test account subsequently completed first-email
binding and sign-in using the newly verified address. Live inspection confirmed
the pending state before confirmation, the original browser losing private
project access afterward, and the final verified email with the username and
existing revision-4 stage retained. Email receipt, link interaction and password
entry were performed by the owner. See the
[first-email binding evidence](docs/evidence/2026-10-03-deployment/README.md#first-email-sign-in-and-retained-stage).

## Android test scheduling

The owner requested Android device testing after the PR has been submitted and
its checks have passed. Keep the existing successful APK build evidence separate
from deferred installation, launch and physical gameplay acceptance. Final
installation from `main` is verified after merge. On 4 October, the owner
separately authorized updating existing PR #110 and marking it Ready for review.
Remaining live tests are deferred, not marked as passed; see the current
acceptance checklist in `GUIDE.md`.
