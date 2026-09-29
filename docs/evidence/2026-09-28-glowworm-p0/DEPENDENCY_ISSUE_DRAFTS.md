# Proposed dependencies for Issue #51

Local drafts only, prepared 2026-09-28. D1–D5 are local identifiers, not GitHub issue numbers. No issues or comments have been published. When authorized, create these as linked dependencies of #51 and replace the local IDs with actual issue links before merging substantial engine changes.

Proposed primary owner for all five: **@RIOne1**, matching #51's current assignee. Implementation can be performed by Codex under the user's authorization. Device validation belongs to the user/tester, and each PR still requires a non-author team reviewer. Proposed priority: **High** for D1–D4; **Medium** for D5. These are suggestions for the child issues, not existing metadata. Milestone: unassigned. Estimated effort must be revisited after P2 rather than inheriting the parent issue's Medium estimate blindly.

## D1 — Add versioned slope and tilt-slide movement for mobile levels

**Goal:** Extend the current deterministic pure-Dart movement system so a player can climb and descend real slopes, tilt to accelerate in a low slide, pass under arches and stop safely.

**Scope:** Slope support/collision, low-stance hitbox, blocked stand-up behaviour, speed limits, ground transitions, deterministic derived tilt input and a minimal prototype room. Follow ADR 0001; preserve old flat-world movement.

**Acceptance and tests:** Demonstrate ascent, descent, slope seams, slide/low ceiling, gap landing and safe stopping; preserve existing jump/coyote/buffer behaviour; test pause, death, restart and deterministic replay. Add versioned contracts, shared valid/invalid fixtures, supported-runtime checks and Web authoring support before integration. Record physical-phone tilt playability separately from synthetic input tests.

**Dependencies:** P0/P1; integrate with D2 for concurrent cave sliding and sound. **Out of scope:** Full chapter layout, new physics engine or production character animation. **Feeds:** T1, T6, T8, T9.

## D2 — Support concurrent movement tilt and microphone input with audible ambience

**Goal:** Allow the cave's movement tilt and sound-triggered light events to coexist while the game soundscape remains audible, without self-triggering or leaking capture after interruption.

**Scope:** Explicit multi-source ownership, one sound event routed to the carried lamp and eligible local swarms, calibration/threshold policy, bounded retriggering, audio-session coexistence and shared lifecycle cleanup. Preserve the existing single-target/stop-audio policy for older rooms until intentionally versioned.

**Acceptance and tests:** On a physical iPhone, sliding must continue during a sound event and sound activation must continue when entering slide terrain. Test quiet calibration, ordinary player sounds, in-game waterfall/music/footstep interference, prolonged noise, denied permission, missing/unavailable input, pause/background/death/exit and capture interruption. Record hardware, code identity, false-trigger observations and limitations; mocked microphone tests alone do not meet acceptance. Include Android route/hardware results before final platform delivery.

**Dependencies:** P0; D1 for combined movement demonstration; expose a bounded event interface to D3. **Out of scope:** Speech recognition, raw-audio storage, location collection or an ordinary-phone touch-success bypass. **Feeds:** T2, T3, T6, T9.

## D3 — Add bounded cave lighting, guiding swarms and natural hazard components

**Goal:** Implement the approved contrast between a limited warm headlamp and a broader cool guiding swarm, alongside readable cave hazards.

**Scope:** Deterministic lamp expiry/refresh and swarm routes, nearby activation, occlusion/render separation, attached ceiling glowworms, fixed lethal feeding strands, intermittent lateral currents and cracking ledges. Treat the paper-bird HTML as design inspiration, not reusable implemented behaviour. Keep low arches dependent on D1.

**Acceptance and tests:** Teach each hazard before combinations. Test light expiry/retrigger without teleportation or unlimited stacking, foreground/background thread distinction, strand collision, water warning/active/safe phases, ledge lifecycle and checkpoint recovery. Test at intended phone scale and with reduced motion; add shared contracts/fixtures, actual runtime support and Web authoring/equivalent-input support. Keep rendering and normalized simulation state separate.

**Dependencies:** D2 for native sound events; D1 for low arches; D4 for integrated section recovery. **Out of scope:** Moving lethal strands in the first version, combat, changes to old hazard semantics or automatic full-campaign reskinning. **Feeds:** T3, T6, T9.

## D4 — Add single-stage section orchestration and scenic ferry continuation

**Goal:** Run several bounded maps as one official stage and extend the ferry with an intermediate NPC stop, boarding, autopilot, scenic milestones and a final manual landing.

**Scope:** Validated stage manifest/content identity, atomic transitions, one stable campaign ID, safe section resumes, boat/passenger state, skip-to-dock and final-goal-only completion. Preserve old single-map stages and progress records. Keep each existing V2 map within its limits unless a separately reviewed format revision is required.

**Acceptance and tests:** Section exits never complete the whole stage. Test failed/duplicate transitions, pause, death, restart, exit, reload, mismatched content, failed writes and future save versions. Resume before boarding safely or after takeover without replaying completed boarding or duplicating the NPC. Skip-to-dock must restore a usable landing without granting completion. Preserve old save/route fixtures; use bounded section replays and test orchestration separately, or explicitly version an expanded replay format. Record both Android and iOS route/recovery evidence before final delivery.

**Dependencies:** P0; D2 for source shutdown; D1/D3 for integrated challenge sections. **Out of scope:** One continuous giant map (GUIDE option B), arbitrary scripts, remote save storage or a complete cinematic editor. **Feeds:** T5, T6, T10, T11.

## D5 — Add a validated gouache asset pack and profile the scenic rendering budget

**Goal:** Turn the accepted P1 visual direction into a separate reusable runtime pack while preserving all existing chapter artwork.

**Scope:** Reserve `glowworm-gouache-v1` pending registration; define logical scale, anchors, alpha/emission layers, resource catalogue, export provenance, caching/disposal and equivalent Web/Mobile rendering. Profile a dense scene with glow points, reflections, waterfall, boat and two passengers before mass asset production.

**Acceptance and tests:** Reject unknown pack versions/resources; use no arbitrary level-supplied URLs or filesystem paths. Build at least three layouts to verify joins and silhouettes at target scale. Retain exact old generated-pack checks. Record phone performance and quality decisions; obtain approval per production-asset batch instead of claiming the thirteen concept PNGs are runtime-ready sprites.

**Dependencies:** P1; D3/D4 render/state interfaces and P2 performance findings before final export specifications. **Out of scope:** Global reskin, removal of existing art, unrelated dependency upgrades or AI-image provenance omissions. **Feeds:** T4, T7, T8–T11.

## Publishing and integration checklist

- Link D1–D5 to #51; keep #51 focused on the integrated level, campaign entry, guidance and playtest evidence.
- Reconcile #51's body owner/priority placeholders with its actual metadata.
- Keep immutable old fixtures and document deliberate new versions in each dependency PR.
- Do not close #51 on the basis of P0/P1 acceptance; complete the route, recovery, cross-client checks and physical-device evidence first.
