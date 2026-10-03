-- Expand only the existing snapshot version/pack constraint. No tables,
-- columns, document rewrites or historical snapshot/hash changes are needed.
-- Pixel remains valid historical storage; runtime gates still reject new grants.
BEGIN;
ALTER TABLE playtest_snapshot DROP CONSTRAINT playtest_snapshot_versions;
ALTER TABLE playtest_snapshot ADD CONSTRAINT playtest_snapshot_versions CHECK (
  (schema_version = 1 AND rules_version = 'legacy-1' AND asset_pack_id = 'paper-theatre-v1') OR
  (schema_version = 2 AND rules_version = 'swaybound-1' AND asset_pack_id IN (
    'paper-theatre-v1', 'pixel-ruins-v1', 'glowworm-gouache-v1',
    'alpine-gouache-v1', 'round-door-gouache-v1'
  ))
);
COMMIT;
