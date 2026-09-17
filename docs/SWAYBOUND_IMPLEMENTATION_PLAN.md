# Swaybound implementation plan

Status: implementation plan, revision 0.5, retained as the design baseline. Local delivery status is recorded in the [execution ledger](SWAYBOUND_EXECUTION_LOG.md); future-tense descriptions below are not the current implementation status.
Date: 2026-09-08
Product: **Swaybound / 倾光之境**
Branch: `feat/swaybound-complete-project`

Current execution boundary (2026-09-08): implement the complete feature set and verify it locally, using simulators overnight. The user will test physical devices in the morning. No remote pushes, Issue/PR creation, merges, deployment, public tunnels or cloud-resource changes in this run. Physical-device acceptance and public delivery remain later phases, entered only after user testing and explicit instruction to proceed. Their absence does not block completion of the scoped local-development Goal.

The consolidated current product proposal is [the Chinese master plan](SWAYBOUND_MASTER_PLAN_ZH.md). This English document is its implementation companion. The latest user steering selects B Paper Theatre for a production trial and authorises a timely fallback to pixel art, represented by candidate E. See the [sensor capability evidence](SWAYBOUND_SENSOR_CAPABILITIES.md), [six style directions](SWAYBOUND_STYLE_DIRECTIONS.md), [interactive reference gallery](SWAYBOUND_STYLE_GALLERY.html), and [Goal readiness pack](SWAYBOUND_GOAL_READINESS_ZH.md). For current campaign count, sensor scope, and art-selection status, the master plan takes precedence over earlier conversation proposals. None of these documents is an implementation-completion claim.

## Mandate and starting point

The user authorised an independent branch and a complete creative implementation: naming, icon, original visual direction, mobile controls, sensor-driven obstacles and levels, a desktop level editor, supporting services, and documentation. Modularity and ease of later modification are requirements.

This plan describes that expanded branch. It is not evidence of team-wide adoption or a replacement for the historical first-release MVP on other branches. The former exclusions of final art, sensor mechanics, moving platforms, larger maps, multiple drafts, and public publishing are intentionally expanded here. Repository review and merge rules continue to apply.

The branch was created from the verified remote main commit `b655e2c9c0902a9bc373d5c7474fa480f9639ef9`, then fast-forwarded to the existing movement work at `9d70786c58dfc73fe66e6f556333e5b9e701cdbc`. This incorporates movement as a development dependency; it does not merge its PR into main. Existing worktrees and local iOS signing changes are separate.

Current reusable implementation: pure-Dart movement, fixed-step simulation, solid collision, touch/keyboard adapters, and the movement test room. Web and API are foundation applications; the shared package currently contains basic JSON types. Authentication, persistent drafts, full level contracts, sensors, publishing, and the complete cross-device flow still need implementation.

## Product and creative direction

A small light-carrying traveller restores responsive mechanisms across a world that reacts to motion, direction, sound, and visual input. Touch controls move the traveller; sensor interaction changes clearly marked mechanisms or occurs at safe puzzle stations. Short levels emphasise legible challenges, quick retries, and experimentation. Swaybound / 倾光之境 remains a working name. B Paper Theatre is the first production direction; E Pixel Ruins is the authorised fallback.

- Proposed expanded campaign: four chapters, four levels each, plus optional device-specific challenge rooms. This expands the earlier twelve-level proposal to teach additional sensor families. Aim for short first-completion sessions, measured through actual playtests rather than assumed from map size.
- The first vertical slice includes one representative level with a complete editor-to-phone round trip. The remaining fifteen follow after the mechanics and creation tools work.
- Six visual candidates: A Watercolour Sky, B Paper Theatre, C Neon Observatory, D Clay Miniature, E Pixel Ruins, F Ink and Light. These are original generated concept references, not approved production assets or rendered gameplay.
- Palette and material tokens are candidate-specific in the style reference. The original illustrated floating-island concept is candidate A, not a locked art direction. Validate contrast and non-colour cues in actual screens after selection.
- For B, use limited 2D paper layers, clear cutout edges and consistent shallow shadows, without physical paper simulation. If the three-layout production test still shows seams, misleading surfaces, dependence on bespoke per-level art, or measured art-rendering performance failures after two focused repair rounds, record the evidence and switch to E without another style-selection question. Missing physical-device evidence or temporary image-service failure alone does not establish artistic infeasibility. Preserve semantic IDs, anchors, animation states and gameplay when switching.
- Typography direction: a rounded geometric display face for titles, a plain readable sans serif for controls, and a compact monospaced face for editor coordinates. Select and bundle licensed fonts during the asset milestone.
- Icon direction: a recognisable light/response motif translated into the selected art style; six small candidate treatments accompany the reference boards. The logotype and icon do not carry essential gameplay instructions.
- Deliver a character, idle/run/jump/fall/death/finish presentation, terrain, one-way platforms, hazards, goals, sensor mechanisms, layered backgrounds, interface icons, music or ambience, short sound effects, and optional haptic cues.
- Store original editable sources, generated assets, prompts, licences, and transformation scripts with an asset manifest. Use ImageGen for suitable original bitmap art; keep UI icons and simple geometry editable where appropriate. Do not copy commercial game characters or extracted assets.

## Mobile experience

Home provides campaign, play a shared level, an optional device laboratory, and settings. Playtest entry supports QR and PIN. Camera and microphone access are requested when their scanning or puzzle use begins, with an explanation and an equivalent non-sensor path. Settings cover sensitivity, recentering, equivalent controls, sound, haptics, reduced motion, and permission/capability status.

Preserve responsive movement, variable-height Ground Jump, Coyote Time, Jump Buffer, and the existing Space-only keyboard jump contract. Add pause/resume, restart/exit, death/respawn, attempts, checkpoint behaviour where authored, goals, and saved campaign progress. Prototype swipe dash with explicit gesture arbitration and an equivalent button before committing its level-design role; a swipe must not silently consume or delay ordinary jump input.

The production camera uses a bounded follow view with look-ahead and a comfortable dead zone. The debug room retains a full-world overview. Backgrounds fill display edges; controls and essential text respect safe areas. Do not stretch sprites. Keep landing zones, hazards, and the player outside thumb-obscured areas where possible. Verify both landscape directions, narrow/wide phones, and foreground/background transitions.

## Multimodal sensor mechanics

| Mechanism | Phone action | Authored parameters | Equivalent control |
| --- | --- | --- | --- |
| Rail platform | Gentle left/right tilt | Track endpoints, speed limit, response curve | Left/right slider or buttons |
| Wind field | Gentle forward/back tilt | Direction, force range, affected region | Wind-strength slider |
| Light bridge | Hold within a forgiving stability band | Charge time, tolerance, active duration | Hold-to-charge button |
| Resonance switch | One gentle motion pulse | Threshold, cooldown, target action | Pulse button |
| Prism gate | Small relative rotation in a marked station | Angle range, target band, linked gate | Rotate left/right controls |
| Compass beacon | Align a measured heading at a safe station | Relative or calibrated heading target, tolerance, dwell | On-screen direction dial |
| Echo flower / rhythm lock | A soft sound or short rhythm | Baseline-relative level, pulse spacing, tolerance | Tap rhythm or level slider |
| Colour lens / shadow gate | Present an ordinary colour or shade the camera view | Colour range, relative brightness band, dwell | Colour selection or shade slider |

The primary proposal now covers five hardware-source families: accelerometer, gyroscope, magnetometer, microphone, and camera. The original first five mechanics use only two families; this distinction must stay explicit. Optional device rooms add real proximity, barometric pressure, and independent ambient-light adapters where exposed, with GNSS/location as a separate stationary optional entry. Camera-derived brightness is not an independent ambient-light sensor, and haptics are output rather than an input sensor.

The capability matrix defines actual platform availability, permissions, adverse platform effects, substitute controls, and evidence. Hardware presence and application access are separate. iOS proximity behaviour can affect screen visibility, so it is not a normal continuous-action segment. Pressure may initialise a slowly varying environmental parameter for a ballast puzzle; do not demand precise hand-height measurement. Location does not require walking while playing. Main campaign completion remains possible without granting microphone/camera access or owning every sensor, while native sensor routes remain implemented and explicitly verifiable.

Process microphone and camera signals locally. Do not retain, upload, or include raw audio/video in gameplay logs or replay fixtures; replay uses derived interaction channels. Use baseline-relative audio values, not an uncalibrated claim of physical sound-pressure level. Do not require sustained vigorous shaking. Introduce sensor interaction in safe stations before combinations with platforming. The first rail platform stays horizontal; rotating solid surfaces require a separate collision decision.

The sensor pipeline is:

`SensorAdapter -> capability/permission state -> calibration and signal processing -> bounded WorldInputFrame channels -> fixed-step mechanism logic`

The existing player movement aggregator is not the destination for analogue world control. Keep `PlayerInputFrame` and `WorldInputFrame` separate. Motion events carry timestamps; continuous values are sampled at simulation steps and one-shot pulses are consumed once. Pause, stale readings, sensor failure, and recentering have explicit behaviour. Stop subscriptions when unused.

Provide live-device and recorded/synthetic adapters through the same interface. Store normalised frame streams for reproducible tests; do not promise identical output from unspecified raw sensor sampling. Detect capabilities, present calibration and a usable fallback, and record the chosen control mode with play results.

Relative rotation may need processed device attitude behind a native adapter; do not integrate raw angular velocity indefinitely and call it a stable angle. Distinguish gyro-derived relative rotation from magnetic heading. Verify actual plugin behaviour and permission/configuration requirements before selecting dependencies. Author safe zones, dwell windows, sensor-channel bindings and equivalent inputs in the editor; a level must declare capability alternatives explicitly.

## Contracts and extension rules

Preserve the meaning of `LevelDocumentV1`. Introduce V2 for extended dimensions, new mechanism entities, bounded signal links, and capability requirements. Specify size/entity/connection limits before implementation and test at those limits. Provide V1/V2 fixtures, explicit validation, and a V1-to-V2 upgrade of editable copies. Never rewrite immutable snapshots during migration.

Keep data format, gameplay rules, and presentation identity distinct: `schemaVersion`, `rulesVersion`, and `assetPackId`. Freeze one executable rules version first; reject unsupported rules with a useful explanation instead of always running the latest rules under an old identifier.

Every obstacle definition includes a stable kind and definition version, parameter schema and defaults, editor metadata, placement constraints, required capabilities, visual ID, and valid/invalid fixtures. The shared declarative catalogue drives editor validation and ordinary property controls. Explicit Dart registration maps supported kinds to compiled behaviour implementations.

Adding a mechanism is complete only when its contract, editor controls, runtime behaviour, visuals, tests, and example level all exist. Add a catalogue-completeness check so the editor cannot publish an unsupported kind. Custom property widgets may handle complex tracks or links while respecting the same schema.

Signal connections allow a small whitelist of sources and actions, such as a threshold or pulse opening a target gate. Validate target types, fan-out, cycles or propagation bounds, and evaluation order. Levels contain no executable Dart/JavaScript, arbitrary expressions, or arbitrary asset URLs.

Document spawn anchors, coordinate origin, one-way landing conditions, hazard hit regions, checkpoint resets, moving-platform carry/crush behaviour, and death/goal priority. Faster dash and moving platforms require swept collision or controlled substeps; do not assume the existing static target-AABB collision is sufficient.

## Module responsibilities

| Module | Owns | Must not own |
| --- | --- | --- |
| Movement and world simulation | Fixed-step movement, collision, mechanisms, level events | Flutter widgets, HTTP, sensor SDKs, image dimensions |
| Input adapters | Touch, keyboard, motion, magnetic/audio/visual/environment input, calibration, replay | Direct mutation of player/world position |
| Mobile presentation | Flame rendering, camera, animation, sound/haptics, HUD | Alternative physics or server ownership rules |
| Level loading | Parse, validate, version compatibility, world construction | Separate gameplay for official and shared levels |
| Editor document engine | Commands, selection, undo/redo, local editing state | DOM/Canvas event details or database access |
| Editor presentation | Canvas, tools, property controls, validation display | Another physics implementation |
| Authoring and publishing API | Auth, ownership, revisions, snapshots, sessions, results, publication | Client-trusted owner IDs or mutable published content |
| Asset packs and design tokens | Semantic asset IDs, frames, anchors, fonts, palette, audio | Collision shapes or gameplay balance |

Retain Flutter/Flame, React, Fastify, PostgreSQL, Prisma, Better Auth, and the monorepo. Add seams where there are real alternatives: live/replayed sensors, bundled/remote levels, and test/production dependencies. Avoid a global event bus, a giant settings singleton, or speculative plugin infrastructure.

A later browser play-preview should embed/reuse the Dart runtime with synthetic motion input, rather than implement TypeScript physics. The first required playable preview is on the phone; the desktop editor always offers geometric and validation previews.

## Desktop creation and online flow

Deliver a project list with multiple drafts, templates, a canvas, selection/paint/erase tools, grid snapping, pan/zoom, copy/paste, undo/redo, typed property controls, sensor channels and links, validation locations, save state, recovery, and a mobile-test panel. One drag stroke is one undo command. Keep explicit server save separate from the local safety copy.

### Tile-first authoring

The user confirmed tile/block construction inspired by Terraria and Mario Maker on 2026-09-08. Use a 32-logical-pixel grid, preserving existing V1 semantics. V2 changes bounded map dimensions, not the gameplay size of a cell. Texture resolution and art style are independent of the logical grid.

- Paint terrain, one-way platforms and directional hazards with brush, line, rectangle, fill and erase tools. Their logical kinds determine collision and placement rules.
- Place gates, sensor switches, moving platforms, spawn and goal as grid-anchored components with definition-controlled footprints, including multi-cell footprints. Store stable entity IDs, initial anchors, allowed orientation, parameters and tracks. Runtime movement remains continuous; moving-platform positions are simulation state, not edits to the terrain grid.
- Place decorative tiles, walls and scenery on non-colliding layers. Art may extend past a cell without changing the defined footprint or obscuring gameplay boundaries.

Keep static tile data and identified mechanism entities distinct within one level document. New mechanisms belong to V2; preserve V1 and old snapshots. Define occupancy, layer overlap and allowed transforms per kind, with editor overlays for occupancy and collision bounds. Move, erase and undo multi-cell components atomically. Entity deletion must handle affected links; grouped copy allocates fresh IDs and remaps internal links, excluding external links by default. Undo includes entities and links. Rotating a sprite does not implicitly add slope or rotating-solid physics.

Autotiling selects top edges, inner/outer corners, walls and fill from neighbouring logical cells, recomputing only affected neighbourhoods. Decorative variants use stable seeds. Asset packs share semantic IDs and anchor conventions; switching a skin cannot change collision, occupancy or mechanism behaviour. Input adapters own shared hardware subscriptions; placed sensor components bind to processed channels rather than opening a new microphone/camera/motion stream per object. Channels distinguish continuous values, held states and one-shot events. Broadcast events to all bound mechanisms, each processing them once; reject incompatible bindings in the editor.

Before mass asset production, assemble at least three distinct layouts in the editor from the same small production tileset. Verify long surfaces, corners, narrow columns, pits, mechanism joins, collision readability and phone rendering. Concept boards are style references, not proof of this acceptance gate. Official levels use this same authoring pipeline.

### Persistence and publication

Expanded workspaces allow structurally well-formed incomplete work to be saved as an authoring document. Creating a playable snapshot additionally requires complete spawn/goal and gameplay validation. Use separate schemas or explicit validation levels; never weaken the playable-document contract silently. Structural validation still does not prove solvability.

Save requests bind to the submitted content and revision; subsequent edits remain unsaved after an older request succeeds. Snapshot creation checks the expected saved revision transactionally. A result panel identifies the exact snapshot and warns when the current draft has newer edits. Handle conflicts without discarding local work.

The temporary flow remains `Draft -> PlaytestSnapshot -> PlaytestSession -> PlaytestResult`, with QR/PIN expiry, ownership checks, token hashing, rate limits, and an exact content/rules binding. Define concurrent session creation, repeated resolve, multiple devices, and result-credential lifetimes explicitly. Result submission is idempotent; local completion and server receipt are separate states.

Public features include author profiles, level browsing/search, level details, stable published versions, an author dashboard, publication submission, moderator review with reasons, unpublish/archive behaviour, and reporting. Draft changes never alter an approved published version. Public sharing does not reuse expiring playtest credentials. Define moderator assignment through trusted server configuration/administration, never self-selected signup fields.

First release results are client-reported completion and attempts, not trusted competitive rankings. Competitive anti-cheat, real-time multiplayer, user script execution, and paid marketplace features are outside this finite complete version.

## Delivery sequence and acceptance gates

The table retains final product acceptance criteria. For the current local run, validate the software paths in milestones 1–4 with simulators and synthetic/fallback sensor input, implement milestone 5 features against the local services, and produce milestone 6 local handoff material. Record physical-device, comfort/performance and public-network acceptance as deferred phases, never as passed. Do not attempt them overnight.

| Milestone | Work | Exit evidence |
| --- | --- | --- |
| 0. Baseline | Independent branch, consolidated scope, sensor evidence, six visual concepts, feature catalogue, Goal preflight | B-first/E-fallback decision is recorded; environment and access gaps are explicit; new product code is not claimed complete |
| 1. Playable foundation | Runtime loading, basic hazards, one-way platforms, goals, respawn, pause, camera and touch layout | A real phone completes the first teaching room; regression tests and lifecycle checks pass |
| 2. First cross-device slice | Contracts, auth, database migrations, minimal editor, save, immutable snapshot, QR/PIN, result | A newly edited level reaches a phone and its real completion is shown on Web for the exact version |
| 3. Sensors and authoring | Five primary sensor families, device-laboratory adapters, catalogue/property tools, collision extensions, fallback and replay | Every supported mechanism can be authored, saved, played and replay-tested; native device paths and fallback paths have separate evidence |
| 4. Authoring and content | Complete editor tools, recovery, sixteen proposed campaign levels and four optional device rooms, selected final art/audio/icon, settings | Campaign progression and authoring work with consistent presentation and explicit sensor/fallback modes |
| 5. Public product | Browsing, stable publication versions, review, author management, unpublishing, public deployment and basic operations | Independent accounts and an external-network phone complete real author/publish/play/result journeys, including rejection and expiry |
| 6. Delivery and maintenance | Database operations, clean setup, performance/device/security checks, documentation and demonstration | Build/run matrix, external-network evidence and reproducible handoff reflect actual results; unrun checks remain explicit |

During milestone 2, establish a local Web/API/PostgreSQL environment and test authentication, snapshots, expiry and result retry there. Use a development-only local email capture service for verification/recovery flows, without sending external email. Prepare deployment files, migration commands, health checks, configuration examples and backup/restore procedures locally. Defer actual staging/production deployment, production-cookie checks and external-network verification until the user has completed testing and explicitly proceeds to that phase.

Use small coherent local commits within this integration branch. Track work and future issue/PR drafts in local documents during this run; do not create or modify remote issues, push, open PRs or merge. Preserve existing local iOS identity/signing edits. Explain the larger integration scope and retain reviewer-friendly module/milestone summaries for the later review phase.

Parallel ownership after interfaces are settled: gameplay/motion, editor/authoring, API/data, and integration/art/QA. Use separate worktrees when agents modify overlapping runtime or shared files. Assign shared contract/lockfile changes to one owner, then integrate against the same fixtures. Review implementation independently of its author where possible; an agent review does not substitute for the required teammate PR approval.

## Verification and documentation

Test behaviour through module interfaces: movement/mechanism transitions and collision, motion normalisation/replay, TS/Dart fixtures and hashes, undo/recovery/save races, auth and cross-user access, real PostgreSQL session/publishing transactions, and complete UI journeys. Include frame-time and memory measurements on declared test levels and devices. Distinguish a build, a simulator run, real sensor input, and comfortable physical-device play.

For each completed milestone, store commands/results, relevant screenshots or recordings, known limitations, and the exact revision. Use profile/release builds for performance evidence. Check maximum supported map complexity and failure states such as missing motion sensors, denied camera access, expired sessions, unsupported formats, offline completion, and conflicting edits.

Documentation deliverables: a current README/start guide, product/game design, architecture and accepted ADRs, level format and migration reference, adding-an-obstacle guide, replacing-assets guide, control/calibration guide, player and editor manuals, API/deployment/database operations, device/performance/security evidence, asset/font/audio licences and AI use, release notes, and a reproducible final demo script. Keep formal technical reference in English with Chinese explanations where they help the user.

Local Goal completion requires a runnable local product, passing applicable local checks and an accurate handoff, not generated source alone. Physical-device signing, actual sensor interaction and public deployment are deliberately deferred, not missing prerequisites for this run. Clearly distinguish local completion from final device/public acceptance. The latter still requires real evidence and subsequent user instruction before external actions.

## Motion reference sources

- [Flutter Community sensors_plus](https://pub.dev/packages/sensors_plus)
- [Apple processed device motion](https://developer.apple.com/documentation/coremotion/getting-processed-device-motion-data)
- [Android sensor coordinates and availability](https://developer.android.com/develop/sensors-and-location/sensors/sensors_overview)
- [Android rotation sensors](https://developer.android.com/develop/sensors-and-location/sensors/sensors_position)
- [Android emulator virtual sensors](https://developer.android.com/studio/run/emulator-extended-controls)

These sources establish capability distinctions; they do not constitute device validation for Swaybound.
