# Shared level contracts

Pure TypeScript data definitions and validation shared by Web and API. Mobile consumes the checked-in V1/V2 fixtures through independent immutable Dart parsers. V2 catalogue metadata is generated into a compiled Dart copy; the pure Dart mechanism simulation is implemented separately. Mobile V2 presentation, native sensor adapters and snapshot transport remain upcoming work.

## Implemented V1 contract

`LevelDocumentV1` preserves the historical 32 × 18 map, 32 logical pixels per cell, row-major terrain (`empty`, `solid`, `oneWay`), and six object kinds. An object is `{kind, x, y}` with integer grid coordinates. A playable document requires one spawn and one goal, neither inside solid terrain. Each cell can contain at most one object; spikes may be authored on terrain according to their directional face. At most 576 objects and 65,536 canonical UTF-8 bytes are accepted. Unknown fields, identifiers, non-JSON values and out-of-bounds coordinates fail validation.

`validateLevelV1` returns located issues. `parseLevelV1` throws `LevelValidationError` on failure and copies successful input. `createEmptyLevelV1` supplies a valid starter room. V1 is not weakened to allow half-finished playable documents; V2 has its own authoring validation mode.

`canonicalJson` sorts object keys by UTF-16 units and preserves array order. It uses ECMAScript primitive serialization, rejects nonfinite numbers, invalid Unicode, cycles and non-JSON objects, and bounds nesting to 64 levels. It accepts already-parsed JSON values; duplicate property names must be rejected by any raw JSON ingress parser if that parser exposes duplicates. `canonicalHash` hashes canonical UTF-8 through standard Web Crypto, returning lowercase SHA-256. Validate a level before using its hash as snapshot metadata.

Serialization follows [RFC 8785](https://www.rfc-editor.org/rfc/rfc8785), including the Unicode and numeric constraints. This module contains original implementation code. Cross-language numeric vectors must be verified before Dart/TypeScript equivalence is claimed.

## Schema and cross-client fixtures

`schema/level-v1.schema.json` describes V1 structure using JSON Schema 2020-12. Runtime validation additionally enforces cell occupancy, solid/spawn/goal exclusion and the byte limit. Neither structural validation nor schema validation proves a level is solvable.

`fixtures/v1/starter.json` contains the document, exact canonical string and SHA-256. `fixtures/v1/invalid.json` records rejection cases and stable reason codes. Both TypeScript and Dart tests read these same files. The mobile immutable `LevelDocumentV1` serializes its known keys in canonical order and normalizes accepted integer-valued numbers to integers. V1 contains no arbitrary strings or floating-point parameters; its matching hash does **not** establish a general Dart JCS implementation for future schemas. Extend the shared fixture suite whenever changing a supported format.

## V2 authoring and catalogue

See [V2 format and extension rules](../../docs/SWAYBOUND_LEVEL_V2.md) for the complete field, limit and placement reference. `COMPONENTS` contains 29 frozen definitions; `CHANNELS` contains 15 derived channel definitions covering nine hardware families and explicit equivalent controls. Neither catalogue presence nor a valid schema is a claim that a mobile runtime implements a component.

- `validateLevelV2(value, 'draft')` permits missing spawn/goal but validates all structure, parameters, bindings, occupancy, tracks and signal links.
- `validateLevelV2(value, 'playable')` additionally requires a named room, exactly one spawn/goal and no unused channels. It does not prove solvability.
- `validateSnapshotV2(value, runtimeSupport)` additionally rejects unsupported runtime/schema/rules/asset/component versions. Future playtest/publication endpoints must use this gate with the actual compiled mobile support manifest, not derive support from this catalogue.
- `parseLevelV2` copies validated data; `upgradeV1ToV2` upgrades a detached authoring copy without changing an immutable source snapshot.
- `signalEvaluationOrder` produces stable source-before-target ordering independent of the order of entities/links in the authoring arrays.

`schema/component-catalogue.json`, `schema/level-v2.schema.json`, `fixtures/v2/` and `apps/mobile/lib/levels/generated/component_catalogue_data.dart` are generated, reviewed artifacts. The Dart file contains authoring metadata and must not be treated as a runtime/render support manifest. Integer/Unicode canonical vectors and the same per-component rejection fixtures are checked in both languages. Regenerate explicitly after an intentional contract change:

```bash
bash scripts/node-tool.sh npm run build --workspace @journalocracy/contracts
bash scripts/node-tool.sh node packages/contracts/scripts/generate-v2-fixtures.mjs
```

Contract tests check that generated files still match, compile both schemas using Ajv 8.20.0 in strict [JSON Schema 2020-12 mode](https://ajv.js.org/json-schema.html#draft-2020-12-breaking), and exercise the shared fixtures. Ajv is a contracts-only development dependency; production validation has no new dependency. The catalogue fixture covers all component data types but is **not** an authored, solvable campaign level.

The historical catalogue fixture keeps its canonical identity. Folding bridges,
compass bridges and the later `ferryPlatform`, `tiltElevator`, and `prismBridge`
have separate additive fixtures. `travelling-mechanisms.json` covers the three
new version-1 kinds; it does not replace old rail, wind, prism-wheel or compass
beacon snapshot data. New vehicle tracks must be monotonic along their axis;
the legacy rail and pressure-lift track acceptance stays unchanged. A prism
bridge has no configurable `latch` flag: its completed bridge remains locked.

```bash
bash scripts/node-tool.sh npm run test --workspace @journalocracy/contracts
```

### Slide compatibility

Slide reaches use V1 speed-only rightward controls. Bidirectional Slide V2 and
its upgrade action are withdrawn; validation rejects retired V2 snapshots
without modifying their contents. Other Workshop traversal features remain
supported. See [the decision](../../docs/adr/0004-alpine-ascent-and-reusable-themes.md#slide-withdrawal--owner-decision-4-october-2026).
