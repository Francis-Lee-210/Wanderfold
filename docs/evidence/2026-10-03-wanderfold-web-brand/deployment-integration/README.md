# Wanderfold and deployment PR #110 integration

This isolated sparse clone combines the compact UI and Wanderfold working candidate
(c9340cc snapshot based on 52d562f) with deployment PR #110 at
f05eb9765be07866a18bfe276abdb52975e7449e. The active feature branch and other
worktrees were not changed. Local disposable integration commits are 41dd683 and
06d1065; only the final tree is used below.

Three conflicts were resolved: App.tsx, AuthGate.tsx and ProjectLibrary.tsx.
The compact shared header, Wanderfold story copy, page-focus attributes,
functional headings, per-action busy labels, and collection activity state stay.
PR #110 contributes environment-specific verification/recovery/error copy,
production local-inbox hiding, same-origin production API URLs, and the hashed
Dart runtime. AccountSettings, RemoteDraft, API/Vite/runtime declarations and
README merged automatically. WorkshopBoundary retains its 15-second test timeout.

The Web build uses the existing pinned dependency installation and resolved
Mobile package configuration. Node 24.20.0/npm 11.19.0 were selected by node-tool.sh.
No dependency, toolchain or mobile asset change was authored for this check.

## Checks

From apps/web:

```sh
bash ../../scripts/node-tool.sh node ../../node_modules/vitest/vitest.mjs run --maxWorkers=1 src/projects/api.test.ts src/account/AuthGate.test.tsx src/account/AccountSettings.test.tsx src/projects/remote-draft.test.ts
```

Passed: 4 suites, 47 tests.

From the temporary repository root:

```sh
SWAYBOUND_FLUTTER_SDK='/Users/LITC/Documents/COMPSCI 734/3-Assignment/project-implementation-journalocracy/.cache/toolchains/flutter' bash scripts/node-tool.sh npm run build --workspace @journalocracy/web
```

Passed: contracts, shared Dart compile, TypeScript, production Vite build.
The build emitted assets/desktop-runtime-cdd1cb7091c3b898.js. Vite reported its
existing >500 kB application-chunk advisory; it is not a build failure.

```sh
bash scripts/node-tool.sh node apps/web/scripts/wanderfold-integration-browser-check.mjs
```

The custom acceptance command serves only loopback preview/development ports
5291 and 5292 and intercepts every API call with fictional transport data.
Passed: Chromium and WebKit, each against production and development. Each run
covered 11 authentication cases and 3 mail presentation cases, with no page errors.
Both production runs saved the draft and loaded the content-hashed Dart bridge
into a canvas with actual drawn pixels. See results.json for detailed API origins
and screenshots for production
sign-in, verification, email settings and actual shared Dart canvas rendering.
Production checks exercise relative same-origin requests; development keeps the
existing loopback default. Registration callback and reset redirect origins are
also checked. The fixture script is a reviewable temporary artifact.

This is source and browser integration evidence only. No real database,
mail capture/provider, public HTTPS endpoint, external account or physical device
was contacted or accepted. It does not establish live deployment or email delivery.

## Handoff

- deployment-web-policy.patch is the resolved deployment Web behavior delta
  against the captured Wanderfold candidate. It excludes API/mobile/server work.
- conflict-resolution-against-pr110.patch records the resolved compact UI in the
  three conflicted files against PR #110. It assumes the other Wanderfold sources
  are present when applying.
- wanderfold-integration-browser-check.mjs is the reviewable temporary fixture
  script. Copy it under apps/web/scripts in a prepared merged tree to rerun;
  it writes its results to integration-evidence at that repository root.

These patches are handoff/reference artifacts. They were not applied to the active
feature branch. PR #110 and the brand branch still need ordinary team review and
merge coordination.
