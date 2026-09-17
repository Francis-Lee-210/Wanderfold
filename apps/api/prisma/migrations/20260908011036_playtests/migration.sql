BEGIN;

-- CreateTable
CREATE TABLE "playtest_snapshot" (
    "id" UUID NOT NULL,
    "draft_id" UUID NOT NULL,
    "draft_revision" INTEGER NOT NULL,
    "title" VARCHAR(80) NOT NULL,
    "document" JSONB NOT NULL,
    "content_hash" CHAR(64) NOT NULL,
    "schema_version" INTEGER NOT NULL,
    "rules_version" VARCHAR(40) NOT NULL,
    "asset_pack_id" VARCHAR(80) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "playtest_snapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "playtest_session" (
    "id" UUID NOT NULL,
    "draft_id" UUID NOT NULL,
    "snapshot_id" UUID NOT NULL,
    "request_id" UUID NOT NULL,
    "token_hash" CHAR(64) NOT NULL,
    "pin_lookup" CHAR(64),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "revoked_at" TIMESTAMP(3),

    CONSTRAINT "playtest_session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "playtest_result_grant" (
    "id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "token_hash" CHAR(64) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "playtest_result_grant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "playtest_result" (
    "id" UUID NOT NULL,
    "grant_id" UUID NOT NULL,
    "client_result_id" UUID NOT NULL,
    "report" JSONB NOT NULL,
    "report_hash" CHAR(64) NOT NULL,
    "received_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "playtest_result_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "playtest_throttle" (
    "key" CHAR(64) NOT NULL,
    "window_start" TIMESTAMP(3) NOT NULL,
    "count" INTEGER NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "playtest_throttle_pkey" PRIMARY KEY ("key","window_start")
);

-- CreateIndex
CREATE UNIQUE INDEX "playtest_snapshot_draft_id_draft_revision_key" ON "playtest_snapshot"("draft_id", "draft_revision");

-- CreateIndex
CREATE UNIQUE INDEX "playtest_snapshot_id_draft_id_key" ON "playtest_snapshot"("id", "draft_id");

-- CreateIndex
CREATE UNIQUE INDEX "playtest_session_token_hash_key" ON "playtest_session"("token_hash");

-- CreateIndex
CREATE UNIQUE INDEX "playtest_session_pin_lookup_key" ON "playtest_session"("pin_lookup");

-- CreateIndex
CREATE INDEX "playtest_session_draft_id_created_at_id_idx" ON "playtest_session"("draft_id", "created_at", "id");

-- CreateIndex
CREATE INDEX "playtest_session_expires_at_idx" ON "playtest_session"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "playtest_session_draft_id_request_id_key" ON "playtest_session"("draft_id", "request_id");

-- CreateIndex
CREATE UNIQUE INDEX "playtest_result_grant_token_hash_key" ON "playtest_result_grant"("token_hash");

-- CreateIndex
CREATE INDEX "playtest_result_grant_session_id_idx" ON "playtest_result_grant"("session_id");

-- CreateIndex
CREATE INDEX "playtest_result_received_at_id_idx" ON "playtest_result"("received_at", "id");

-- CreateIndex
CREATE UNIQUE INDEX "playtest_result_grant_id_client_result_id_key" ON "playtest_result"("grant_id", "client_result_id");

-- CreateIndex
CREATE INDEX "playtest_throttle_expires_at_idx" ON "playtest_throttle"("expires_at");

-- AddForeignKey
ALTER TABLE "playtest_snapshot" ADD CONSTRAINT "playtest_snapshot_draft_id_fkey" FOREIGN KEY ("draft_id") REFERENCES "draft"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "playtest_session" ADD CONSTRAINT "playtest_session_draft_id_fkey" FOREIGN KEY ("draft_id") REFERENCES "draft"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "playtest_session" ADD CONSTRAINT "playtest_session_snapshot_id_draft_id_fkey" FOREIGN KEY ("snapshot_id", "draft_id") REFERENCES "playtest_snapshot"("id", "draft_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "playtest_result_grant" ADD CONSTRAINT "playtest_result_grant_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "playtest_session"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "playtest_result" ADD CONSTRAINT "playtest_result_grant_id_fkey" FOREIGN KEY ("grant_id") REFERENCES "playtest_result_grant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Non-revoked allocation is unique even when concurrent application instances
-- create sessions. Expired sessions are revoked when their map is retested.
CREATE UNIQUE INDEX playtest_session_one_current_per_draft
ON playtest_session (draft_id) WHERE revoked_at IS NULL;

ALTER TABLE playtest_snapshot
  ADD CONSTRAINT playtest_snapshot_revision_positive CHECK (draft_revision > 0),
  ADD CONSTRAINT playtest_snapshot_hash CHECK (content_hash ~ '^[a-f0-9]{64}$'),
  ADD CONSTRAINT playtest_snapshot_document CHECK (jsonb_typeof(document) = 'object' AND document ? 'schemaVersion' AND (document->>'schemaVersion')::integer = schema_version),
  ADD CONSTRAINT playtest_snapshot_versions CHECK (
    (schema_version = 1 AND rules_version = 'legacy-1' AND asset_pack_id = 'paper-theatre-v1') OR
    (schema_version = 2 AND rules_version = 'swaybound-1' AND asset_pack_id IN ('paper-theatre-v1', 'pixel-ruins-v1'))
  );
ALTER TABLE playtest_session
  ADD CONSTRAINT playtest_session_lifetime CHECK (expires_at = created_at + interval '24 hours'),
  ADD CONSTRAINT playtest_session_token_digest CHECK (token_hash ~ '^[a-f0-9]{64}$'),
  ADD CONSTRAINT playtest_session_pin_digest CHECK (pin_lookup IS NULL OR pin_lookup ~ '^[a-f0-9]{64}$'),
  ADD CONSTRAINT playtest_session_revoked_pin CHECK (revoked_at IS NULL OR pin_lookup IS NULL);
ALTER TABLE playtest_result_grant
  ADD CONSTRAINT playtest_grant_lifetime CHECK (expires_at > created_at),
  ADD CONSTRAINT playtest_grant_token_digest CHECK (token_hash ~ '^[a-f0-9]{64}$');
ALTER TABLE playtest_result
  ADD CONSTRAINT playtest_report_digest CHECK (report_hash ~ '^[a-f0-9]{64}$'),
  ADD CONSTRAINT playtest_report_document CHECK (jsonb_typeof(report) = 'object' AND report ? 'clientResultId' AND report->>'clientResultId' = client_result_id::text AND report->>'outcome' = 'passed');
ALTER TABLE playtest_throttle
  ADD CONSTRAINT playtest_throttle_count CHECK (count BETWEEN 1 AND 1000000),
  ADD CONSTRAINT playtest_throttle_time CHECK (expires_at > window_start);

-- No application route mutates these records. The database also refuses
-- accidental UPDATEs. Explicit operational deletion/fixture cleanup can still
-- cascade from an account; immutable does not mean indefinite retention.
CREATE FUNCTION swaybound_reject_immutable_update() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Immutable Swaybound record cannot be updated' USING ERRCODE = '23514';
END;
$$;
CREATE TRIGGER playtest_snapshot_immutable BEFORE UPDATE ON playtest_snapshot
FOR EACH ROW EXECUTE FUNCTION swaybound_reject_immutable_update();
CREATE TRIGGER playtest_result_immutable BEFORE UPDATE ON playtest_result
FOR EACH ROW EXECUTE FUNCTION swaybound_reject_immutable_update();

COMMIT;
