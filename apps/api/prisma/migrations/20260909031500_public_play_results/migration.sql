BEGIN;

CREATE TABLE "publication_play_grant" (
  "id" UUID NOT NULL,
  "publication_id" UUID NOT NULL,
  "version_id" UUID NOT NULL,
  "token_hash" CHAR(64) NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expires_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "publication_play_grant_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "publication_play_grant_fields" CHECK (
    token_hash ~ '^[0-9a-f]{64}$' AND expires_at = created_at + INTERVAL '7 days'
  )
);
CREATE TABLE "publication_play_result" (
  "id" UUID NOT NULL,
  "grant_id" UUID NOT NULL,
  "client_result_id" UUID NOT NULL,
  "report" JSONB NOT NULL,
  "report_hash" CHAR(64) NOT NULL,
  "received_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "publication_play_result_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "publication_play_result_fields" CHECK (
    report_hash ~ '^[0-9a-f]{64}$' AND jsonb_typeof(report) = 'object'
  )
);
CREATE UNIQUE INDEX "publication_play_grant_token_hash_key" ON "publication_play_grant"("token_hash");
CREATE INDEX "publication_play_grant_version_id_expires_at_idx" ON "publication_play_grant"("version_id", "expires_at");
CREATE UNIQUE INDEX "publication_play_result_grant_id_client_result_id_key" ON "publication_play_result"("grant_id", "client_result_id");
CREATE INDEX "publication_play_result_received_at_id_idx" ON "publication_play_result"("received_at", "id");
ALTER TABLE "publication_play_grant" ADD CONSTRAINT "publication_play_grant_version_id_publication_id_fkey"
  FOREIGN KEY ("version_id", "publication_id") REFERENCES "publication_version"("id", "publication_id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "publication_play_result" ADD CONSTRAINT "publication_play_result_grant_id_fkey"
  FOREIGN KEY ("grant_id") REFERENCES "publication_play_grant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE FUNCTION swaybound_guard_public_play_grant() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM publication_version v JOIN publication p ON p.id = v.publication_id
    WHERE v.id = NEW.version_id AND p.id = NEW.publication_id AND v.status = 'approved'
      AND p.current_version_id IS NOT NULL AND p.hidden_at IS NULL AND p.blocked_at IS NULL) THEN
    RAISE EXCEPTION 'Public play starts from a visible approved version' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER publication_play_grant_create_guard BEFORE INSERT ON publication_play_grant
  FOR EACH ROW EXECUTE FUNCTION swaybound_guard_public_play_grant();
CREATE TRIGGER publication_play_grant_immutable BEFORE UPDATE ON publication_play_grant
  FOR EACH ROW EXECUTE FUNCTION swaybound_reject_immutable_update();
CREATE TRIGGER publication_play_result_immutable BEFORE UPDATE ON publication_play_result
  FOR EACH ROW EXECUTE FUNCTION swaybound_reject_immutable_update();

COMMIT;
