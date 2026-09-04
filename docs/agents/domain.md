# Domain Docs

How engineering agents should consume this repository's domain documentation.

## Before exploring

- If `CONTEXT-MAP.md` exists at the repository root, read it and then read each
  context relevant to the work.
- Otherwise, read the root `CONTEXT.md` when it exists.
- Read system-wide ADRs under `docs/adr/` and any context-specific ADRs named by
  `CONTEXT-MAP.md`.

If these files do not yet exist, proceed silently. Domain-modeling workflows
create them lazily when terminology or durable decisions are resolved.

## Current layout

The repository currently uses a single-context layout: one root `CONTEXT.md`
with architectural decisions under `docs/adr/`.

If an approved change introduces `CONTEXT-MAP.md`, that map becomes the
authoritative entry point for locating applicable contexts and context-specific
ADRs.

## Vocabulary

Use the canonical terms defined by the applicable context in issues,
specifications, tests, documentation, and code-facing descriptions. Do not
silently replace a defined term with a synonym.

If required terminology is missing or conflicts with current usage, resolve the
language through domain modeling before implementation.

## Architectural decisions

Read ADRs relevant to the area being changed. If proposed work contradicts an
accepted ADR, surface the conflict explicitly instead of silently overriding
it.
