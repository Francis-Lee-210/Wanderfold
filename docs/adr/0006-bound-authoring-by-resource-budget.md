---
status: proposed
---

# Bound author-defined maps by shared resource budgets

Issue #71 implements W06 of the approved Web authoring plan. Authors may choose
map width and height without the previous independent 128-column/64-row caps.
This supersedes only ADR 0003's ordinary/public axis limits. The explicit trusted
Glowworm entry point, official manifest identity and all official resource limits
remain separate.

Ordinary V2 maps retain their dense row-major terrain, rear-decoration and
front-decoration arrays. The format version, canonical JSON ordering, SHA-256
identity, tile size, component definitions and historical snapshots do not
change. No stored document is migrated or rewritten. Existing valid V1 and V2
content continues to parse; older clients with the previous hard-coded axis
limits can reject new wider/taller documents and must be updated together with
the API and Web/Dart runtime before those documents are distributed.

The shared ceilings are:

| Resource | Ordinary authoring and public snapshots | Trusted official Glowworm |
| --- | --- | --- |
| Dimensions | Safe integers, minimum 16 × 12 | Minimum 16 × 12, maximum 512 × 48 |
| Total cells | 16,384 | 24,576, additionally bounded by official axes |
| Canonical UTF-8 bytes | 524,288 | 786,432 |
| Entities | 256 | 128 |
| Channels / links / fan-out / track points | 32 / 512 / 8 / 8 | Same |
| Validation diagnostics | At most 128, with truncation explicitly reported | Same |

A width or height maximum is derived by dividing the cell budget by the other
axis; there is no independent new authoring rectangle such as 1365 × 1024.
Those numbers are only safety bounds derived from the minimum opposite axis.
Reject invalid dimensions and area before creating validation tables, resized
layers or clipboard rectangles. Keep the existing transport, local recovery and
history byte ceilings; accepting a larger aspect ratio does not enlarge them.

The 16,384-cell choice preserves useful room for mechanisms within the existing
512 KiB wire budget: four representative empty documents occupy approximately
361 KiB, and a document with 254 rails and eight long track points occupies
448,694 bytes. A doubled 32,768-cell empty dense map already occupies roughly
721 KiB before mechanisms and exceeds the document/recovery envelope. These are
capacity measurements, not an assertion that every composition under the cell
cap fits the independent byte cap.

Both validators build two summed-area terrain tables once per validation. A
horizontal or vertical moving footprint is checked as one swept rectangle per
segment rather than one footprint query at every travelled cell. Invalid body
bounds or component dimensions prevent sweep/occupancy work. Diagnostics are
bounded, including malformed layers and crowded repeated tracks. The generated
JSON Schema documents derived axis and layer ceilings; the runtime additionally
checks the cross-field cell product, exact array lengths and canonical bytes.

The editor fits the complete document at any supported aspect ratio. Below
12.5% zoom it uses an explicitly labelled structural overview cached by immutable
document and visible layers. Pointer movement and panning reuse that bitmap.
Detailed terrain, repeated backdrops and elevator rail marks are culled to the
viewport; vehicle activation previews use segment rectangles rather than a tile
loop. This changes presentation only; canonical content and simulation geometry
are unchanged.

The accompanying [capacity evidence](../evidence/2026-10-01-large-maps/README.md)
records the measured environment and verification limits. Real browser/API and
compiled shared-runtime acceptance remain distinct from source/contract tests.
Native phone frame-time and hardware-sensor acceptance are not established by
these desktop measurements.
