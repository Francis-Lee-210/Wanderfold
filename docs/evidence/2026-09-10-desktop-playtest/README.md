# Desktop Play here verification — 10 September 2026

The current `feat/swaybound-complete-project` branch adds an independent desktop
player to the HTML workshop. `Play here` copies the latest valid draft, including
focused fields and unsaved edits. It reads no account state and never writes
back to the authoring model. The desktop bridge compiles the production Mobile
movement, collision and mechanism core. Web owns input lifecycle and drawing.

## Automated checks

Commands ran from the repository root with the pinned Node wrapper:

```bash
bash scripts/node-tool.sh npm run check
bash scripts/node-tool.sh npm run test:desktop-playtest --workspace @journalocracy/web
.cache/toolchains/flutter/bin/cache/dart-sdk/bin/dart analyze apps/web/desktop-runtime
bash -n scripts/build-desktop-playtest.sh
git diff --check
```

- Workspace art, lint, typecheck, tests and production build passed. Web: 105
  tests in 18 files; API unit checks: 6 tests; contracts: 37 tests and generated
  fixture consistency. No API implementation or Mobile gameplay source changed.
- Desktop adapter: 30 pure Dart checks, including 21 maps compared with the raw
  Mobile simulation for 480 ticks each, checkpoint/respawn/completion and station
  lifecycle. Compiled JavaScript: all 21 V2 maps, 18 equivalent mechanism
  stations, real movement-to-goal and error/disposal boundaries passed.
- New Web checks cover immutable draft copies, focused title commit, history,
  closing during async load, retry, native button/checkbox Space operation,
  jump edges, fractional fixed-step timing, focus/visibility loss and delayed
  load into an inactive page. Resuming never adds suspended wall time.
- Dart analyzer reported no issues. The generated runtime is 159,376 bytes and
  is excluded from Git. The Web build currently reports Vite's advisory for a
  main chunk slightly above 500 kB; the build succeeds.

## Actual browser checks

The in-app Chromium browser loaded the normal workshop on
`http://127.0.0.1:5173/`. `Play here` opened its existing anonymous draft. A trusted
Space key showed a jump and trusted Escape showed Paused/Continue while keeping
the modal open. Its visible paper scene was inspected.

The development-only `/desktop-runtime/browser-check.html` uses an isolated
in-memory draft, the actual Workshop/dialog, local compiled Dart and real RAF
timing. Synthetic DOM keydown/keyup events stay held across frames; this is
browser integration evidence, not a claim of physical keyboard or sensor input.
Its report returned all eight checks passed:

1. Opening committed the still-focused unsaved title.
2. The native-dialog cancel handler paused and froze elapsed time.
3. R began Attempt 2 while retaining cumulative time, matching Mobile.
4. Held D + Space crossed a spike, reached a checkpoint and completed with zero
   deaths through the actual game loop.
5. Returning preserved the complete document and working Undo/Redo history.
6. Reopening used the next focused title edit.
7. North Garden's compass station accepted N only after the required hold;
   Keep result & play then resumed the room.
8. Held D crossed the locked deck over the pit and reached the far-shore exit
   without jumping or dying.

The locked compass scene was visually inspected in this task. Its cardinals,
horizontal deck, spike pit, waiting player and sensor controls were visible.
Station framing additionally fits remote mechanisms and their complete tracks;
ordinary play retains the player camera. Reproduce the scene with **Show locked
compass scene** in the development check page.

## Fresh installation and removal

A temporary source snapshot used `git archive HEAD` plus the new feature files,
without carrying over node_modules, `.dart_tool` or generated runtime output.
`npm ci --offline --no-audit --no-fund` and `flutter pub get --offline` resolved
the locked dependencies from the machine's caches. Web production build then
passed, generating the player afresh with the documented SDK selection.

In that temporary snapshot only, removal of the two feature directories, build
script, generated runtime, the single Workshop import/mount and package build
hooks left the original editor buildable. All original 84 Web tests in 16 files
passed, and no desktop runtime remained in the output. The working repository
retains the complete feature. See the [removal instructions](../../../apps/web/README.md#local-playtesting).

## Boundaries

Desktop controls provide explicit equivalent sensor values/pulses. Physical
phone sensing and new native builds were not part of this change. No account
revision, publication or mobile completion report is produced by a desktop run.
The test fixture changes North Garden's spawn and exit for a bounded crossing;
the original bundled map is unchanged.

The project-required online `npm audit --audit-level=high` was rejected by
automatic approval review because it would send dependency metadata to the npm
registry. It has not run and requires user authorization. Dependency versions
and lockfiles were not changed. Local install-script review reported no
unreviewed scripts in the working checkout.
