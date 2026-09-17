BEGIN;

-- CreateTable
CREATE TABLE "author_profile" (
    "id" UUID NOT NULL,
    "user_id" TEXT NOT NULL,
    "display_name" VARCHAR(60) NOT NULL,
    "bio" VARCHAR(600) NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "author_profile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "publication" (
    "id" UUID NOT NULL,
    "draft_id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    "current_version_id" UUID,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "hidden_at" TIMESTAMP(3),
    "blocked_at" TIMESTAMP(3),
    "blocked_reason" VARCHAR(1000),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "publication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "publication_version" (
    "id" UUID NOT NULL,
    "publication_id" UUID NOT NULL,
    "draft_id" UUID NOT NULL,
    "snapshot_id" UUID NOT NULL,
    "number" INTEGER NOT NULL,
    "request_id" UUID NOT NULL,
    "request_hash" CHAR(64) NOT NULL,
    "description" VARCHAR(1200) NOT NULL,
    "difficulty" VARCHAR(20) NOT NULL,
    "sources" TEXT[],
    "status" VARCHAR(20) NOT NULL DEFAULT 'pending',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewed_at" TIMESTAMP(3),
    "reviewer_id" TEXT,
    "review_reason" VARCHAR(1000),

    CONSTRAINT "publication_version_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "publication_event" (
    "id" UUID NOT NULL,
    "publication_id" UUID NOT NULL,
    "actor_id" TEXT NOT NULL,
    "action" VARCHAR(30) NOT NULL,
    "version_number" INTEGER,
    "reason" VARCHAR(1000) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "publication_event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "community_report" (
    "id" UUID NOT NULL,
    "publication_id" UUID NOT NULL,
    "version_id" UUID NOT NULL,
    "reporter_id" TEXT NOT NULL,
    "category" VARCHAR(30) NOT NULL,
    "details" VARCHAR(1000) NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'open',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMP(3),
    "resolver_id" TEXT,
    "resolution" VARCHAR(1000),

    CONSTRAINT "community_report_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "author_profile_user_id_key" ON "author_profile"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "publication_draft_id_key" ON "publication"("draft_id");

-- CreateIndex
CREATE INDEX "publication_author_id_created_at_id_idx" ON "publication"("author_id", "created_at", "id");

-- CreateIndex
CREATE UNIQUE INDEX "publication_id_draft_id_key" ON "publication"("id", "draft_id");

-- CreateIndex
CREATE INDEX "publication_version_status_created_at_id_idx" ON "publication_version"("status", "created_at", "id");

-- CreateIndex
CREATE UNIQUE INDEX "publication_version_id_publication_id_key" ON "publication_version"("id", "publication_id");

-- CreateIndex
CREATE UNIQUE INDEX "publication_version_publication_id_number_key" ON "publication_version"("publication_id", "number");

-- CreateIndex
CREATE UNIQUE INDEX "publication_version_publication_id_request_id_key" ON "publication_version"("publication_id", "request_id");

-- CreateIndex
CREATE INDEX "publication_event_publication_id_created_at_id_idx" ON "publication_event"("publication_id", "created_at", "id");

-- CreateIndex
CREATE INDEX "community_report_status_created_at_id_idx" ON "community_report"("status", "created_at", "id");

-- CreateIndex
CREATE UNIQUE INDEX "community_report_reporter_id_version_id_key" ON "community_report"("reporter_id", "version_id");

-- AddForeignKey
ALTER TABLE "author_profile" ADD CONSTRAINT "author_profile_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "publication" ADD CONSTRAINT "publication_draft_id_fkey" FOREIGN KEY ("draft_id") REFERENCES "draft"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "publication" ADD CONSTRAINT "publication_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "author_profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "publication" ADD CONSTRAINT "publication_current_version_id_id_fkey" FOREIGN KEY ("current_version_id", "id") REFERENCES "publication_version"("id", "publication_id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "publication_version" ADD CONSTRAINT "publication_version_publication_id_draft_id_fkey" FOREIGN KEY ("publication_id", "draft_id") REFERENCES "publication"("id", "draft_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "publication_version" ADD CONSTRAINT "publication_version_snapshot_id_draft_id_fkey" FOREIGN KEY ("snapshot_id", "draft_id") REFERENCES "playtest_snapshot"("id", "draft_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "publication_event" ADD CONSTRAINT "publication_event_publication_id_fkey" FOREIGN KEY ("publication_id") REFERENCES "publication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "community_report" ADD CONSTRAINT "community_report_publication_id_fkey" FOREIGN KEY ("publication_id") REFERENCES "publication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "community_report" ADD CONSTRAINT "community_report_version_id_publication_id_fkey" FOREIGN KEY ("version_id", "publication_id") REFERENCES "publication_version"("id", "publication_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "community_report" ADD CONSTRAINT "community_report_reporter_id_fkey" FOREIGN KEY ("reporter_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Domain invariants complement the application transaction/role checks.
ALTER TABLE author_profile ADD CONSTRAINT author_profile_fields CHECK (
  revision > 0 AND length(btrim(display_name)) > 0
);
ALTER TABLE publication ADD CONSTRAINT publication_fields CHECK (
  revision > 0 AND ((blocked_at IS NULL AND blocked_reason IS NULL) OR
    (blocked_at IS NOT NULL AND blocked_reason IS NOT NULL AND length(btrim(blocked_reason)) >= 5))
);
ALTER TABLE publication_version ALTER COLUMN sources SET NOT NULL;
ALTER TABLE publication_version ADD CONSTRAINT publication_version_fields CHECK (
  number BETWEEN 1 AND 200 AND request_hash ~ '^[0-9a-f]{64}$' AND
  length(btrim(description)) > 0 AND difficulty IN ('gentle', 'moderate', 'demanding') AND
  ((status = 'pending' AND reviewed_at IS NULL AND reviewer_id IS NULL AND review_reason IS NULL) OR
   (status IN ('approved', 'rejected', 'withdrawn') AND reviewed_at IS NOT NULL AND
    reviewed_at >= created_at AND reviewer_id IS NOT NULL AND length(reviewer_id) > 0 AND
    (status <> 'rejected' OR (review_reason IS NOT NULL AND length(btrim(review_reason)) >= 5))))
);
CREATE UNIQUE INDEX publication_one_pending ON publication_version(publication_id) WHERE status = 'pending';
ALTER TABLE community_report ADD CONSTRAINT community_report_fields CHECK (
  category IN ('spam', 'offensive', 'unplayable', 'privacy', 'other') AND length(btrim(details)) >= 5 AND
  ((status = 'open' AND resolved_at IS NULL AND resolver_id IS NULL AND resolution IS NULL) OR
   (status IN ('dismissed', 'action_taken') AND resolved_at IS NOT NULL AND resolved_at >= created_at AND
    resolver_id IS NOT NULL AND length(resolver_id) > 0 AND resolution IS NOT NULL AND length(btrim(resolution)) >= 5))
);

CREATE FUNCTION swaybound_guard_publication() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF (NEW.id, NEW.draft_id, NEW.author_id, NEW.created_at) IS DISTINCT FROM
       (OLD.id, OLD.draft_id, OLD.author_id, OLD.created_at) OR NEW.revision <> OLD.revision + 1 THEN
      RAISE EXCEPTION 'Publication identity is fixed; state changes require the next revision' USING ERRCODE = '23514';
    END IF;
  ELSE
    IF NOT EXISTS (SELECT 1 FROM draft d JOIN author_profile a ON a.user_id = d.owner_id
                   WHERE d.id = NEW.draft_id AND a.id = NEW.author_id) THEN
      RAISE EXCEPTION 'Publication author must own the working draft' USING ERRCODE = '23514';
    END IF;
  END IF;
  IF NEW.current_version_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM publication_version v WHERE v.id = NEW.current_version_id
      AND v.publication_id = NEW.id AND v.status = 'approved'
  ) THEN
    RAISE EXCEPTION 'Only an approved version can be selected' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER publication_state_guard BEFORE INSERT OR UPDATE ON publication
  FOR EACH ROW EXECUTE FUNCTION swaybound_guard_publication();

CREATE FUNCTION swaybound_guard_submission() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'pending' THEN
      RAISE EXCEPTION 'Submissions enter review before approval' USING ERRCODE = '23514';
    END IF;
  ELSE
    IF (NEW.id, NEW.publication_id, NEW.draft_id, NEW.snapshot_id, NEW.number, NEW.request_id,
        NEW.request_hash, NEW.description, NEW.difficulty, NEW.sources, NEW.created_at) IS DISTINCT FROM
       (OLD.id, OLD.publication_id, OLD.draft_id, OLD.snapshot_id, OLD.number, OLD.request_id,
        OLD.request_hash, OLD.description, OLD.difficulty, OLD.sources, OLD.created_at) OR
       OLD.status <> 'pending' OR NEW.status NOT IN ('approved', 'rejected', 'withdrawn') THEN
      RAISE EXCEPTION 'Submission payloads and final decisions are immutable' USING ERRCODE = '23514';
    END IF;
    IF NEW.status IN ('approved', 'rejected') AND EXISTS (
      SELECT 1 FROM draft WHERE id = NEW.draft_id AND owner_id = NEW.reviewer_id
    ) THEN
      RAISE EXCEPTION 'Authors cannot review their own submissions' USING ERRCODE = '23514';
    END IF;
    IF NEW.status = 'withdrawn' AND NOT EXISTS (
      SELECT 1 FROM draft WHERE id = NEW.draft_id AND owner_id = NEW.reviewer_id
    ) THEN
      RAISE EXCEPTION 'Only the author can withdraw a submission' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER submission_state_guard BEFORE INSERT OR UPDATE ON publication_version
  FOR EACH ROW EXECUTE FUNCTION swaybound_guard_submission();

CREATE FUNCTION swaybound_guard_community_report() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'open' OR NOT EXISTS (
      SELECT 1 FROM publication_version WHERE id = NEW.version_id AND status = 'approved'
    ) THEN
      RAISE EXCEPTION 'Reports initially request review of an approved version' USING ERRCODE = '23514';
    END IF;
  ELSIF (NEW.id, NEW.publication_id, NEW.version_id, NEW.reporter_id, NEW.category, NEW.details, NEW.created_at)
      IS DISTINCT FROM (OLD.id, OLD.publication_id, OLD.version_id, OLD.reporter_id, OLD.category, OLD.details, OLD.created_at)
      OR OLD.status <> 'open' OR NEW.status NOT IN ('dismissed', 'action_taken') THEN
    RAISE EXCEPTION 'Report content and final resolutions are immutable' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER community_report_state_guard BEFORE INSERT OR UPDATE ON community_report
  FOR EACH ROW EXECUTE FUNCTION swaybound_guard_community_report();
CREATE TRIGGER publication_event_immutable BEFORE UPDATE ON publication_event
  FOR EACH ROW EXECUTE FUNCTION swaybound_reject_immutable_update();

COMMIT;
