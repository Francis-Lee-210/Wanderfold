# PR #56 review follow-up

The database reload dialog now disables both “Keep editing” and the reload action while the fetch is in flight. Escape is ignored during the same interval through the shared modal busy guard. The recovery copy is cleared only after a successful fetch and account check.

## Verification

- `npm run test --workspace @journalocracy/web -- --run src/projects/ProjectEditor.test.tsx`: passed, 3 tests. Includes delayed success, button and Escape busy behavior, and failed reload preserving browser recovery.
- `npm run lint --workspace @journalocracy/web`: passed.
- `npm run typecheck --workspace @journalocracy/web`: passed.

