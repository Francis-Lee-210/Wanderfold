CREATE TABLE "saved_version" (
    "id" UUID NOT NULL,
    "draft_id" UUID NOT NULL,
    "request_id" UUID NOT NULL,
    "request_hash" CHAR(64) NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "notes" VARCHAR(1000) NOT NULL,
    "draft_title" VARCHAR(80) NOT NULL,
    "document" JSONB NOT NULL,
    "schema_version" INTEGER NOT NULL,
    "content_hash" CHAR(64) NOT NULL,
    "source_revision" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "saved_version_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "saved_version_name_check" CHECK (length(btrim("name")) > 0),
    CONSTRAINT "saved_version_schema_check" CHECK ("schema_version" IN (1, 2)),
    CONSTRAINT "saved_version_revision_check" CHECK ("source_revision" > 0)
);
CREATE UNIQUE INDEX "saved_version_draft_id_request_id_key" ON "saved_version"("draft_id", "request_id");
CREATE UNIQUE INDEX "saved_version_id_draft_id_key" ON "saved_version"("id", "draft_id");
CREATE INDEX "saved_version_draft_id_created_at_id_idx" ON "saved_version"("draft_id", "created_at", "id");
ALTER TABLE "saved_version" ADD CONSTRAINT "saved_version_draft_id_fkey" FOREIGN KEY ("draft_id") REFERENCES "draft"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "saved_version_restore" (
    "id" UUID NOT NULL,
    "draft_id" UUID NOT NULL,
    "version_id" UUID NOT NULL,
    "request_id" UUID NOT NULL,
    "request_hash" CHAR(64) NOT NULL,
    "result" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "saved_version_restore_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "saved_version_restore_draft_id_request_id_key" ON "saved_version_restore"("draft_id", "request_id");
ALTER TABLE "saved_version_restore" ADD CONSTRAINT "saved_version_restore_draft_id_fkey" FOREIGN KEY ("draft_id") REFERENCES "draft"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "saved_version_restore" ADD CONSTRAINT "saved_version_restore_version_id_draft_id_fkey" FOREIGN KEY ("version_id", "draft_id") REFERENCES "saved_version"("id", "draft_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- No API edits or deletes checkpoints. Account cleanup can still cascade.
CREATE FUNCTION reject_saved_version_update() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Saved Versions and restore receipts are immutable';
END;
$$;
CREATE TRIGGER "saved_version_immutable" BEFORE UPDATE ON "saved_version" FOR EACH ROW EXECUTE FUNCTION reject_saved_version_update();
CREATE TRIGGER "saved_version_restore_immutable" BEFORE UPDATE ON "saved_version_restore" FOR EACH ROW EXECUTE FUNCTION reject_saved_version_update();
