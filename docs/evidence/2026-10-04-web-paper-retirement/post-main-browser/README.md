# Post-main browser evidence

Final source is **`3ee278ff27c40c6432f08a46e26f0e1f6245d36b`**, with main pinned to
**`9e450a3b9f9f095913c1b291a4d2d18e25ae2a48`**. The
[final source-only snapshot](final/source-identity.json) records 547 Web source,
browser harness, Contracts source/dist/fixture, runtime, retained-art, avatar,
journey and logo paths. It does not claim a new browser run on this commit.

The user requested avoiding repetitions of unaffected features. Planned final
routing/navigation/UI, 42-scenario Theme and transport/reach matrix repetitions
were therefore cancelled before launch. The retirement entrypoint has no narrow
scope option; its resume seam requires matching source and preserves actual
passes. No fabricated skip/pass records or new harness scope were introduced.
The parent records its current-source in-app smoke separately.

## Confirmed first-core results

These browser runs served **`fca6c2253d2d9971c0b738940776495e60c29998`**.
[Exact commands, exit codes and identities](core-runs.json) record 474 paths; all
hashes matched before and after. HEAD stayed `fca6c22`. The remote `origin/main`
ref was refreshed from `1bd0071` to `9e450a3` during the phase, without changing
the served source. These results do not validate the later avatar integration.

| Harness | Result | Evidence |
| --- | --- | --- |
| Retirement guards and Scene smoke | Interrupted diagnostic attempt: 15 scenarios recorded, 6 passed and 9 failed on a stale File selector. The 34-scenario matrix was not completed. | [explicit incomplete summary](retirement/diagnostic-summary.json), [raw partial report](retirement/browser-results.json), [interrupt/descendant cleanup](retirement/interruption.json) |
| Routing | Chromium and WebKit passed; exit 0 | [exact command/output](routing/command.txt) |
| Project navigation | Chromium and WebKit passed; exit 0 | [exact command/output](project-navigation/command.txt) |
| UI polish | Chromium and WebKit passed; exit 0 | [exact command/output](ui-polish/command.txt), [layout/interaction report](ui-polish/acceptance-report.json.gz) |

The six completed retirement guards covered direct Paper editor/public/admin
links, implicit V1 editor entry, hidden lists and stale-list cache defence in
Chromium. The selector failure occurred after successful Export JSON; the script
then waited for the File summary removed by the merged toolbar. Remaining
retirement cases and WebKit retirement coverage were not completed in this
attempt. The earlier `../browser/` matrices remain historical evidence.

## Harness repairs and source checks

- Restored the complete upstream universal traversal/transport harness after a
  temporary conflict resolver truncated its tail, retaining ferry/reach checks
  and the retirement filter for eight available Scenes.
- Retirement library/recovery/cache cases enter `/projects`, and the Theme
  absence assertion reads actual PaperSelect options. Synthetic fixture
  conversion omits nine retired kinds and preserves the universal ferry.
- Export helpers use the current direct Export JSON button. Saved Versions
  opens its direct button. Existing export, document identity, availability and
  no-write assertions remain.

The synthetic retained-fixture check passed default Theme/Scene, nine-kind
omission, ferry preservation, source immutability and V1/Paper query exclusions:

```sh
bash scripts/node-tool.sh node apps/web/scripts/retained-browser-fixture.check.mjs
```

All six browser entrypoints passed `node --check`. After the toolbar correction,
the three changed scripts again passed syntax checks and scoped ESLint;
[exact commands, exits and script hashes](helper-checks.json) are recorded:

```sh
bash scripts/node-tool.sh npm exec --workspace @journalocracy/web -- eslint scripts/web-paper-retirement-browser-check.mjs scripts/theme-authoring-browser-check.mjs scripts/universal-components-browser-check.mjs
```

The [source-only comparison](final/source-delta-from-first-core.json) lists every
changed common path between the old browser phase and final source. Of thirteen
focused retirement/editor/art/runtime paths, twelve are byte-identical. The
`ProjectEditor.tsx` delta only passes `account.avatarId` into PublicationPanel.
This comparison supports precise reuse boundaries; it does not replace browser
acceptance of the avatar integration.

## Captures and cleanup

[Capture manifest](capture-manifest.json) records SHA-256, dimensions, size and
source qualification for 67 local PNGs. The smallest visually inspected
shortlist is historical `fca6c22` evidence:

- [Paper direct-link guard](retirement/chromium-paper-editor.png): map UI is
  unavailable on Web, with original map and Saved Versions preserved.
- [Retained Glowworm outdoor desktop player](ui-polish/after-desktop-playtest-chromium.png):
  actual shared-runtime rendering, with its paused state visible.

Raw captures remain local for the parent's publication selection. The parent
handles current-source smoke captures and the global publication manifest.

[Cleanup](core-cleanup.json) confirms that all owned runner/harness PIDs are gone.
The interrupted retirement process tree was also checked separately. Every
harness used its own ephemeral loopback Vite port and fictional intercepted
APIs. No real database, account, publication, deployment, production or physical
device acceptance is claimed.
