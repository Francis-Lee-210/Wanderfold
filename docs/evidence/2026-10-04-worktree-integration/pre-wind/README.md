# Pre-wind integration verification

This checks the completed material artwork, editor geometry, spike attachment and moving platform control work after integrating it with React Router main, the novice flow, branding and theme authoring. It was run on 2026-10-04 before the separate continuous wind change.

The feature delta was reconstructed from the verified 508-file pre-wind archive against its matching UI base. Existing historical screenshots retain their original dates and are not evidence of this integration run.

## Integration decisions

- Theme palette restrictions remain authoritative. Imported content and fixed snapshots are preserved; a shared capability profile explicitly adds only the tested moving platform versions for each supported theme.
- Generated JSON schemas and Dart catalogue data come from the merged source, preserving the optional Alpine background field. Existing tracked level fixtures, bundled levels and replay data remain unchanged.
- The Tilt rail teaching example explicitly keeps definition version 1 and its stationary authored shore. New platforms use version 2. Opening the example is still one undoable edit.
- Theme conversion uses the same coordinate rebase as map resizing. Floating and embedded legacy spikes keep their relative positions; a separate unsupported spike move still fails. Four regression cases cover both spike versions, two axes and one Undo.
- Completed native hazard artwork from the primary checkout is included. Unfinished cavern hazard helpers and extra generated art in worktree 3d99 remain excluded.

## Checks

All commands use the repository's existing Node 24.20.0 and Flutter toolchain wrappers. Flutter uses a temporary XDG_CONFIG_HOME so the check does not modify the user's Flutter preferences.

| Check | Result | Output |
| --- | --- | --- |
| Contracts tests, generated V2/public fixture checks | 73 tests passed; generated checks matched | [contracts.txt](contracts.txt) |
| API snapshot playtest document validation | 4 tests passed | [api-playtest-documents.txt](api-playtest-documents.txt) |
| Mobile moving controls, selected/world inputs and runtime profiles | 55 tests passed | [mobile-moving-inputs.txt](mobile-moving-inputs.txt) |
| Web editor, artwork, desktop renderer/sensor feedback, drafts and fixed versions | 34 files, 464 tests passed | [web-focused.txt](web-focused.txt) |
| Shared desktop runtime and compiled JavaScript bridge | 43 runtime checks passed; bridge checks passed | [desktop-runtime.txt](desktop-runtime.txt) |
| Web TypeScript | Passed | [web-typecheck.txt](web-typecheck.txt) |
| Web ESLint | Passed | [web-eslint.txt](web-eslint.txt) |

The Mobile command was `bash scripts/flutter-tool.sh test --no-pub test/gameplay/moving_shore_native_input_test.dart test/gameplay/selected_mechanism_input_test.dart test/gameplay/world/moving_marked_shores_test.dart test/playtests/moving_runtime_test.dart test/playtests/theme_runtime_test.dart`. The other command lines are recorded at the start of their output files.

These are local automated checks. They do not assert physical-device completion, deployment, QR/PIN acceptance or public publication. The final integration checks and fresh browser screenshots are recorded by the parent evidence document.
