# Campaign story production worklog

Issue #104, source baseline `a49b8d2`, branch `feat/104-campaign-story-cinematics`.

## Scope and checkpoints

- [x] User selected S01-B irregular comic grammar and full-page-to-independent-landscape presentation. Exact approved references frozen in selections.
- [ ] Production masters, page composition, transcripts and reproducible bounded exports. Classroom lectern removed; correct reader-facing book art and spine retained.
- [ ] Generic bounded page player, controls, accessibility, reduced motion and lifecycle.
- [ ] Recoverable story sidecar and coordinator; legacy entitlement, reset and interrupted handoff reconciliation.
- [ ] Automatic CG01/02/03/04/06, boundary replay controls and CG05 tower-to-orchard transaction.
- [ ] Focused and complete automated validation, normal-app build/install, review evidence.
- [ ] User physical-phone review (cannot be claimed from automated tests/install).

Implementation uses existing controllers, paper UI and preferences; no new gameplay stages, public contracts or state-management packages. Keep campaign schema 3 and all stage identities. Preserve failed/unknown-future story bytes and avoid automatic replay storms on legacy profiles. Replay cannot mutate campaign progress.

Skills read: imagegen; flutter-apply-architecture-best-practices; flutter-build-responsive-layout; flutter-add-widget-test; dart-add-unit-test; dart-run-static-analysis. Repository-specific patterns override generic skill dependency suggestions.

Issue #104 and all comments read through the GitHub connector because `gh` is unavailable. No external writes were made.
