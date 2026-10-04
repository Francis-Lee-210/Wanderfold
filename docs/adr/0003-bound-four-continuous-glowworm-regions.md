---
status: accepted
---

# Bound four continuous regions in the official Glowworm stage

The ordinary authoring axis limits below are superseded by [ADR 0006](0006-bound-authoring-by-resource-budget.md). The trusted official-region limits and provenance boundary remain in force.

The 2026-09-28 device review requests exactly four continuous regions, denser
encounters, less empty walking and larger maps scoped to 5-1. This supersedes
ADR 0002's 25 ordinary-sized section documents, while retaining its deterministic
simulation, hash-bound stage, checkpoint envelope and final-shore completion.

Manifest version 2 requires the ordered zones `pasture`, `entrance`, `colony`,
`ferry`. Each contains a bounded V2-shaped document parsed through an explicit
**official offline** entry point: at most 512 by 48 cells, 128 entities and
786432 canonical UTF-8 bytes. Each cell remains 32 logical pixels. Other component,
channel, link and track bounds remain unchanged. Actual widths are 252, 260, 336
and 128 cells; all heights are 36. A region may contain multiple checkpoints;
metadata gives its first ordinal and the entire stage must contain exactly six.

Public/editor V2 parsing remains 128 by 64 cells with its existing entity and
byte limits. An asset-pack name or JSON flag cannot opt a submitted map into the
official limits. Dart retains the trusted parse provenance outside JSON for
simulation validation. The TypeScript entry point is used by the offline map
generator only. Public snapshot support and the editor format do not expand.

The 25 previous maps and version-1 manifest move to mobile test fixtures. They
continue to test previous collision and restoration cases without remaining in
the application asset bundle. All earlier campaign maps and art are preserved.

A region owns one simulation at a time. Terrain surface runs are cached against
immutable map identity and culled by the viewport. Cavern entity groups and
hanging-rock collision boxes are cached. World animation repaints per frame;
unchanged HUD state refreshes at most ten times per second. Backgrounds retain
source proportions and tile in world space. These reduce work but do not prove
native frame-time acceptance; record new device timings separately.

The revised content hash deliberately invalidates old 5-1 in-progress resumes;
stable campaign IDs keep earlier completion and settings. Normal `main.dart`
remains the home/campaign/settings entry. Chapter 5-1 follows 4-4 using unchanged
unlock rules. Its menu reuses the ordinary paper panel, preferences owner and
explicit checkpoint/restart/leave choices. The separate inspection target keeps
its own saves and full-light review control.

Authority: the user's nine-point follow-up and scoped permission to increase
5-1 map size. No remote publication, push, pull request or merge is authorized.

## 2026-10-04 outdoor hazard revision

The owner's Sheep Trail request removes four outdoor spike entities only, with
surviving IDs and all region/rest bounds unchanged. Their artwork remains in
the asset pack, and cave hazards remain. The exact old-to-new checkpoint
exception is specified in [ADR 0002](0002-compose-the-official-glowworm-stage-from-v2-sections.md#2026-10-04-sheep-trail-checkpoint-compatibility-amendment).
All other content-identity validation continues to apply.
