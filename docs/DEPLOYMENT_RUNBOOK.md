# Using the deployed Web and Mobile apps

This guide helps assessors and first-time users try the existing Wanderfold
service at **[wanderfold.app](https://wanderfold.app)**. Install the native app
on your phone and use the website on your computer. The normal Mobile build
already connects to this service, including when the devices use different networks.

[README](../README.md) · [Mobile installation](DEPLOYED_MOBILE_TESTING.md)
· [Detailed test cases](WEB_MOBILE_TEST_GUIDE.md) · [Campaign walkthrough](MOBILE_WALKTHROUGH.md)

## Before you start

- Check the [version baseline](WEB_MOBILE_TEST_GUIDE.md#version-and-source-baseline):
  these steps target the combined #142/#145 behavior. A newer source checkout
  does not prove that the website, API and installed phone app were updated.
- Use a desktop browser with at least 900 CSS pixels of width for the editor.
- Install Mobile using the linked Android/iPhone instructions. Use a physical
  phone to try sensor puzzles; a simulator is useful for basic screen checks.
- Keep both devices online for loading workshop stages and returning results.
  The installed official campaign can be played offline without an account.
- Create your own account and test stage on the website. If you register with
  email, use an inbox you can access and follow any verification prompt.

## A complete Web-to-phone trial

| Step | What to do | What you should see |
| --- | --- | --- |
| 1 | Open the website and create/sign in to your account | Account access succeeds and your own stage collection is available |
| 2 | Open My stages, name the stage, keep Glowworm gouache / outdoors, then Create stage | The editor opens an empty 32 × 18 map; no floor, start or exit is supplied automatically |
| 3 | Follow the [beginner map recipe](WEB_MOBILE_TEST_GUIDE.md#build-your-first-playable-stage), then Save draft | Earth floor, Traveller start and Exit light are present; Authoring checks shows Ready and Saved · revision N is acknowledged |
| 4 | Choose Play → On this computer and complete the short route | The browser runs the map and returns you to editing with your draft preserved |
| 5 | Choose Play → On phone → Create playtest, review the revision, then Create phone playtest | The panel shows a QR code, six-digit PIN, expiry and the fixed saved stage version |
| 6 | On Mobile, open Workshop → Enter workshop playtest; choose Scan workshop QR, or enter the PIN and tap Load playtest | The expected title, Draft revision N, content hash and expiry load on the phone |
| 7 | Select Play verified snapshot and reach Exit light | Completion is recorded and the app shows its delivery status |
| 8 | Select Refresh results on Web | Client-reported pass appears under the same saved revision/snapshot you just played |

Saving later edits does not change an existing phone snapshot. Create a new
playtest when you want to try the revised stage. Complete the existing test
before replacing it, since a new session can invalidate the earlier one.

The [detailed round-trip test](WEB_MOBILE_TEST_GUIDE.md#web-to-mobile-round-trip)
also covers entering QR and PIN separately, offline completion, delayed result
delivery and expected failures.

For the full beginner recipe, paint Earth across columns 0–31 in rows 15–17,
place Traveller start at (2, 14) and Exit light at (29, 14), then walk right to
finish. Coordinates are zero-based. The linked recipe explains the tools,
placement corrections and readiness state. This simple route checks the
connection without requiring microphone or motion setup.

New Web stages offer **Glowworm**, **Alpine** and **Round Door** across eight
scenes. Paper Theatre maps and their exclusive mechanisms are intentionally
Mobile-only, including when opened through an old Web link. Existing Pixel maps
retain legacy support but Pixel is not a new-stage choice. Existing records are
preserved; use the [compatibility guide](WEB_MOBILE_TEST_GUIDE.md#content-compatibility)
instead of assuming a hidden map was deleted.

## Other features to assess

| Feature | Suggested check | Expected result |
| --- | --- | --- |
| Offline campaign | Play a bundled stage after disconnecting the phone's network | Movement, checkpoints and local progress remain available |
| Sensors | Follow a marked tilt, direction or listening puzzle | The hint explains readiness and the mechanism responds to the appropriate input |
| Saved work | Save a draft, reload Web and reopen it from My stages | The acknowledged saved content returns |
| Saved Versions | Keep a named version, then edit the working draft | The earlier saved version retains its content |
| Community | Browse approved stages and open a published version | Public content can be explored independently of private drafts |
| Preferences | Change supported control/audio settings and reopen the app | Saved preferences are retained |

For the official story, use the [18-stage walkthrough](MOBILE_WALKTHROUGH.md).
It includes microphone preparation, puzzle solutions, Easter eggs and story
transitions. The full [test guide](WEB_MOBILE_TEST_GUIDE.md) provides more detailed
expected results for each feature.

## If something goes wrong

| Symptom | What to try |
| --- | --- |
| The site does not load | Check your Internet connection and try reloading. If it stays unavailable, use the [local Web/Mobile fallback](SWAYBOUND_TEAM_PLAYTEST_GUIDE.md#choose-the-fallback-you-need) and record the time/error |
| Account verification email is missing | Check the address and spam folder, then follow the site's resend/recovery prompt |
| QR scanning is denied or unavailable | Enter the six-digit PIN instead |
| The PIN is rejected | Check the digits and expiry. If the test was replaced or expired, use the current session from Web |
| A different map version appears | Compare the saved version on Web with the phone test. Later draft edits need a new snapshot |
| A listening region appears paused | Allow microphone access and stay quiet through initial calibration and music restoration/measurement; this can exceed two seconds. See the [calibration table](MOBILE_WALKTHROUGH.md#exactly-when-to-stay-quiet) |
| A sensor fails to start | Follow the hint, check app permissions and retry. If prompted, restart the game and wait for calibration again |
| A completed result is still pending | Restore Internet access and follow the available retry action; keep the saved result while checking its status |
| The site still offers Paper, or new Web lists fail | Record a possible version mismatch and use the [local fallback](SWAYBOUND_TEAM_PLAYTEST_GUIDE.md); the new Web and compatible API need to be deployed together |
| An old Slide map is rejected | The bidirectional Slide component was retired. Use a new author-saved snapshot with supported rightward Slide; do not rewrite the fixed snapshot |

For a repeated problem, record the stage, device/OS, app version, exact error and
what you tried. Preserve progress and pending results rather than uninstalling
or clearing app data. See [permissions and recovery](WEB_MOBILE_TEST_GUIDE.md#sensor-permissions-and-recovery)
and [cross-device troubleshooting](WEB_MOBILE_TEST_GUIDE.md#troubleshooting-across-components).

## Record your assessment

Use the [test-result template](WEB_MOBILE_TEST_GUIDE.md#record-the-result) to record
expected and actual behavior, with a screenshot or short recording where useful.
Write Pass, Fail, Blocked or Not run for each scenario. A website loading
successfully is only the first check; complete the phone journey and inspect its
returned result to verify the full interaction.

Record the app/source version when known. The website and an installed phone
build may be updated at different times. The [shared version notes](WEB_MOBILE_TEST_GUIDE.md#version-and-source-baseline)
identify the inspected sources and remaining device limitations. This is a guide
to using the existing service; no deployment credentials or hosting setup are
required from the assessor.
