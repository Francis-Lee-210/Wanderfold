# All contextual help buttons — 2 October 2026

The owner reported an oval question-mark button in the desktop player's Sensor
controls heading. The earlier palette review had not measured buttons inside
the player's native dialog. Its generic `.paper-dialog button` rule imposed a
34px minimum height, overriding the shared help button's 24px minimum. The
result was a 24 × 34px ellipse in the runbar, controls heading and responders;
the same rule also affected Saved Versions.

The dialog minimum-height rule now applies to
`.paper-dialog button:not(.guide-help-button)`. Help retains its shared 24 × 24px
dimensions, zero padding, 1px border, 50% radius and centered 14px question mark.
Ordinary dialog and tilt controls keep their existing minimum heights.

## Reproduction and causal check

[The initial browser reproduction](red-results.json)
records four failing rendered buttons: desktop playtest, Gold Marked shores,
Compass windmill and Tilt rail. Each measured 24 × 34px. The matched-rule
[measurement](repro/before-geometry.json) records the overriding dialog rule.
Changing only the help button's minimum height in a disposable page produced
24 × 24px; after the source fix, the same runnable assertion passed without
that temporary override. See [the causal probe](repro/probe-min-height-geometry.json)
and [the fixed result](repro/after-geometry.json).

## Complete render-site coverage

The shared HelpButton has nine production call sites:

| Context | Source |
| --- | --- |
| Palette heading | `Workshop.tsx` |
| Every palette component row | `Workshop.tsx` |
| Map size summary | `Inspector.tsx` |
| Selected component heading | `Inspector.tsx` |
| Sensor input heading | `Inspector.tsx` |
| Saved Versions heading | `SavedVersionsPanel.tsx` |
| Desktop playtest runbar | `PlaytestDialog.tsx` |
| Sensor controls / inspected-component heading | `PlaytestDialog.tsx` |
| Sensor responder headings | `SensorControls.tsx` |

Advanced tools has no separate question-mark button. Entering Inspect mechanism
changes the existing controls-heading help, and that branch was exercised.
Phone playtest, publication and the public Learn page have no HelpButton call
site. Saved Versions uses a `section[role=dialog]`; its hint is portalled to body.
Play here uses a native `dialog`; its hint stays in the dialog's top layer.

The durable check is `apps/web/scripts/help-buttons-browser-check.mjs`. It starts
its own ephemeral Vite and intercepts fictional owner API responses. It does not
use the running user's pages, accounts, database or stored stages.

| Browser | Geometry checks | Interaction checks | Failures |
| --- | ---: | ---: | ---: |
| Chromium | 221 | 46 | 0 |
| WebKit | 221 | 46 | 0 |

Each browser traversed all **44** current placeable component help buttons at
1370 × 1056, 1280 × 720, 1024 × 768 and 900 × 600. The catalogue count is asserted
against the actual contract; the imported-only Compass windmill is additionally
exercised in the inspector and player. Both open dialog layouts were also
measured at 390 × 844, while the editor retains its existing narrow fallback.
All 442 measured question marks were 24 × 24px, with zero padding and centered
text. No page errors occurred.

Interactions cover hover/focus hints, Enter to open, Escape to close, focus
return, native-dialog hint visibility, help pausing the compiled Dart runtime,
closing help leaving it paused, explicit Resume and cancellation of an
unconfirmed Inspect preview. Normal dialog controls remain at least 34px high;
tilt controls retain at least 45px. The maximum measured text-centre error was
0.5px in Chromium and 0.0035px in WebKit.

## Commands and results

Run from the team repository root. All following commands returned zero:

```bash
bash scripts/node-tool.sh npm run lint --workspace @journalocracy/web
bash scripts/node-tool.sh npm run typecheck --workspace @journalocracy/web
bash scripts/node-tool.sh npm run test --workspace @journalocracy/web
bash scripts/node-tool.sh npm run build --workspace @journalocracy/web
HELP_BUTTON_EVIDENCE_DIRECTORY=/private/tmp/swaybound-all-help-buttons-review-20261002/browser bash scripts/node-tool.sh node apps/web/scripts/help-buttons-browser-check.mjs
bash scripts/node-tool.sh node --check apps/web/scripts/help-buttons-browser-check.mjs
git diff --check
```

The new untracked script was also checked with
`git diff --no-index --check /dev/null apps/web/scripts/help-buttons-browser-check.mjs`.
It emitted no whitespace diagnostics; its exit code of 1 indicates the new-file
difference. The ordinary tracked-file check above returned zero.

The Web suite passed **60 files / 520 tests**. The production build completed;
its existing bundle-size warning remains. Exact timings and raw output are in
[check results](checks/verification-summary.json) and the adjacent logs.
The browser's full measurements and interaction outcomes are in
[browser-results.json](browser/browser-results.json). The current source/runtime
hashes, inventory and summary are in [review-report.json](review-report.json).
Recorded browser screenshot paths refer to the original temporary capture
directory; the copied PNG files are under this record's `browser/` directory.

Both existing web services, 5173 and 5198, were checked to serve the corrected
rule; the current in-app page also showed it in its loaded stylesheet. Inspection
did not reload that page or alter its open draft. Of 103 pre-existing dirty
source/documentation files, only the dialog stylesheet and Web README changed
in this follow-up; the other 101 were byte-preserved. The browser check is new.
See [service checks](service-checks.json) and
[preservation checks](preservation-check.json).

![Fixed runbar, Sensor controls and Tilt rail question marks](repro/after-dialog.png)

![Native-dialog hint and keyboard focus after the fix](browser/chromium-sensor-controls-1370x1056.png)
