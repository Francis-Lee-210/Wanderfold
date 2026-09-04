# Repository Instructions

Follow `CONTRIBUTING.md` for every repository change.

## Context routing

- For product scope, acceptance criteria, or feature prioritisation, read
  `docs/FIRST_RELEASE_MVP.md` and the relevant sections of
  `docs/FIRST_RELEASE_IMPLEMENTATION_GUIDE.md`.
- For workspace structure, dependencies, lockfiles, generated files, CI, or
  toolchain changes, read `docs/FOUNDATION_MAINTENANCE_NOTES.md`.
- For application-specific work, read the README inside the affected application
  under `apps/`.
- When current official course requirements conflict with repository planning
  documents, surface the conflict and follow the latest official requirement.

## Domain language and decisions

Before changing domain behaviour:

- If `CONTEXT-MAP.md` exists, read it and then read the contexts relevant to the
  work.
- Otherwise, read the root `CONTEXT.md` when it exists.
- Read relevant system-wide and context-specific ADRs.
- Use the canonical terminology defined by the applicable context.
- Surface conflicts with an accepted ADR instead of silently overriding it.

See `docs/agents/domain.md` for the current domain-documentation layout and
conventions.

## Verification

Use the validation commands documented by the repository root and the affected
application.

Run focused checks during development and the relevant full check suite before
considering work complete. Report the exact commands run and their results;
unrun checks remain unverified.

## Agent skills

### Issue tracker

Issues and specifications are tracked with GitHub Issues. See
`docs/agents/issue-tracker.md`.

### Domain docs

Follow the current domain-documentation layout described in
`docs/agents/domain.md`.
