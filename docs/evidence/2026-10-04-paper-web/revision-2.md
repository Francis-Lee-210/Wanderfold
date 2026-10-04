# Character identity, wardrobe and Learn follow-up

Local review on 4 October 2026; still on `feat/web-ui-ux-optimization` at
`839bb57`, with no new commit, push, PR, merge or deployment.

## Changes

- Replaced the provisional SVG mark with a generated transparent right-profile
  line drawing of the Chapter 5-1 traveller's head and upper body. The hood,
  headlamp, scarf, cape and backpack follow that mobile reference. Two independent
  CSS lights move a few pixels near the upper right; reduced motion stops them.
- “Your next world” now renders `hero-0` directly from an exact copy of the
  mobile 5-1 atlas. Its SVG viewBox is the mobile manifest rect `[73,28,168,291]`.
- Replaced the old sway/paper slogans with “Wander further. Unfold your world.”
  and the short brand line “Unfold your world”. Kept “A blank page”. Functional
  Paper Theatre theme/mechanism names and internal compatibility keys remain.
- Added 14 Chapter 5 outfit sheets (42 views) and a sticky wardrobe section.
  Scrolling advances left → front → right → next outfit. Direct outfit/view
  controls, resume-scrolling and a skip link are available. Reduced motion uses
  a static section with the same controls. No wheel/touch interception.
- The first 5-1 draft had a misplaced front headlamp and was rejected. The used
  front view places it above the face opening on the centre line. Other rejected
  direction/background variants are not included as project assets.
- Learn now uses the same warm surface, large serif headings, thin rules,
  open spacing and paper chapter selection as the other pages. Its navigation
  reads the confirmed account, refreshes on focus/access changes and rejects
  stale requests. Search, category filters, chapter URLs and article focus remain.

## Asset provenance and limits

Generated masters, all exact prompts/corrections, reference paths and hashes:
[`apps/web/art-source`](../../../apps/web/art-source/README.md), especially
[`generation-log.json`](../../../apps/web/art-source/generation-log.json).
Generation used built-in `image_gen`, not the API/CLI fallback. Runtime WebP
preserves alpha. Source masters are saved alongside their provenance.
The 14 outfits include Cavern, Alpine, the 10 scenic costumes, Round Door without
cloak and Round Door with cloak. Prop/animation variations are not extra outfits.

These are generated new viewpoints based on the mobile references, not original
mobile animation frames or pixel-identical reproductions. Fine detail remains a
visual review item. The workshop character itself is the unmodified mobile frame.
No original mobile files, application behavior or lockfile was changed.

The nine additional scene JPEGs are source-derived exports recorded in
[`public/journey/manifest.json`](../../../apps/web/public/journey/manifest.json).
Read-only Pillow checks confirmed all 15 generated PNGs have majority transparent
pixels, the 14 sheets are 1536 × 1024, all source/Web hashes match, and the reused
5-1 atlas is byte-identical to its mobile source.

## Validation

| Exact command | Result |
| --- | --- |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter VITEST_MAX_WORKERS=2 npm run check` | Local-services 7 tests, art, alpine and round-door checks passed. Initial run found invalid test matcher options; next run reached three outdated Learn title assertions. Both corrected. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter VITEST_MAX_WORKERS=2 sh -c 'npm run lint && npm run typecheck && npm run test && npm run build'` | Lint/typecheck passed across workspaces. Web: 80 files / 790 tests. API: 11 files / 36 tests. Contracts: 76 tests. Build reached a sandbox-denied Dart telemetry log write. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run build` | Passed after allowing existing SDK cache/log access; no source fix required. |
| `VITEST_MAX_WORKERS=2 npm run test --workspace @journalocracy/web -- src/learn/LearnPage.test.tsx src/learn/GuideSidebar.test.tsx src/router.test.tsx` | Passed: 3 files / 25 tests after final chapter-toggle accessible label refinement. |
| `npm run lint --workspace @journalocracy/web` | Passed after final refinement. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run build --workspace @journalocracy/web` | Passed after final refinement. |
| `git diff --check` | Passed. |

Vite retains the existing >500 kB chunk advisory (main bundle about 967 kB,
277 kB gzip). The build completes. Full CLI logs are in `/private/tmp/wardrobe-*.log`.

## Browser evidence

Codex in-app browser, fictional admin fixture on `127.0.0.1:5198`; no real account
or database writes. Standalone Chromium/WebKit suites, real backend and physical
mobile acceptance were not run for this follow-up.

- Desktop scroll visibly traversed 5-1 left → front → right → Alpine left.
- All 14 outfit choices were present. Choosing the last outfit and Right showed
  the travelling cloak/right view; manual selection holds until resume.
- 390 × 844 wardrobe and 360 × 640 controls: no horizontal overflow; controls
  bottom was 624px in the 640px viewport.
- Skip link reached the next section. Reduce motion changed wardrobe sticky
  positioning to relative and logo orb animation to none.
- Learn at 360px: chapter search for “compass”, Compass bridge permalink, collapsed
  index after selection and article focus all verified; no horizontal overflow.
- Temporary viewport overrides were reset. Browser console errors were empty.

| View | Evidence |
| --- | --- |
| Learn and new logo | [Desktop](learn-revised-desktop.jpg) · [Phone](learn-revised-mobile.jpg) |
| Wardrobe / centred 5-1 headlamp | [Desktop](wardrobe-front-desktop.jpg) · [Phone](wardrobe-mobile.jpg) |

Preview: [Journey](http://127.0.0.1:5198/) · [Learn](http://127.0.0.1:5198/learn).

## Inspiration copy follow-up

Added “All inspired by New Zealand.” directly beneath Left / Front / Right,
using the existing muted serif style. Verified in the local fictional preview
at 1280 × 720 and 360 × 640. At 360px, page width remained 360px and the note
ended at 624px, within the viewport. Temporary viewport overrides were reset.

- `npm run lint --workspace @journalocracy/web` — passed.
- `npm run typecheck --workspace @journalocracy/web` — passed.
- `VITEST_MAX_WORKERS=2 npm run test --workspace @journalocracy/web -- src/home/TravellerWardrobe.test.tsx` — 3 tests passed.
- `git diff --check` — passed.

Screenshots: [Desktop](wardrobe-inspiration-desktop.jpg) · [Phone](wardrobe-inspiration-mobile.jpg).
The full suite and production build above predate this copy-only follow-up.
