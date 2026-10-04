BEGIN;

-- Existing reports have no historical text evidence. Do not invent it from
-- their current target; NULL also permits an older API during an upgrade.
ALTER TABLE community_content_report ADD COLUMN reported_content jsonb;
ALTER TABLE community_content_report ADD CONSTRAINT community_report_evidence_shape CHECK (
  reported_content IS NULL OR COALESCE(
    jsonb_typeof(reported_content) = 'object'
    AND reported_content -> 'schemaVersion' = '1'::jsonb
    AND jsonb_typeof(reported_content -> 'revision') = 'number'
    AND (reported_content ->> 'revision') ~ '^[1-9][0-9]{0,9}$'
    AND (reported_content ->> 'revision')::numeric <= 2147483646
    AND jsonb_typeof(reported_content -> 'body') = 'string'
    AND length(btrim(reported_content ->> 'body')) > 0
    AND (
      (post_id IS NOT NULL AND reported_content ->> 'type' = 'post'
       AND jsonb_typeof(reported_content -> 'title') = 'string'
       AND length(btrim(reported_content ->> 'title')) > 0
       AND length(reported_content ->> 'title') <= 120
       AND length(reported_content ->> 'body') <= 10000
       AND reported_content - ARRAY['schemaVersion', 'type', 'revision', 'title', 'body'] = '{}'::jsonb)
      OR (comment_id IS NOT NULL AND reported_content ->> 'type' = 'comment'
       AND length(reported_content ->> 'body') <= 3000
       AND reported_content - ARRAY['schemaVersion', 'type', 'revision', 'body'] = '{}'::jsonb)
      OR (player_review_id IS NOT NULL AND reported_content ->> 'type' = 'review'
       AND reported_content -> 'rating' IN ('1'::jsonb, '2'::jsonb, '3'::jsonb, '4'::jsonb, '5'::jsonb)
       AND length(reported_content ->> 'body') <= 2000
       AND reported_content - ARRAY['schemaVersion', 'type', 'revision', 'rating', 'body'] = '{}'::jsonb)
    ), FALSE
  )
);

CREATE FUNCTION swaybound_guard_content_report() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'open' OR NEW.resolved_at IS NOT NULL OR NEW.resolver_user_id IS NOT NULL OR NEW.resolution IS NOT NULL THEN
      RAISE EXCEPTION 'Content reports initially request review' USING ERRCODE = '23514';
    END IF;
  ELSE
    IF (NEW.id, NEW.reporter_user_id, NEW.post_id, NEW.comment_id, NEW.player_review_id,
        NEW.reason, NEW.details, NEW.created_at, NEW.reported_content) IS DISTINCT FROM
       (OLD.id, OLD.reporter_user_id, OLD.post_id, OLD.comment_id, OLD.player_review_id,
        OLD.reason, OLD.details, OLD.created_at, OLD.reported_content)
       OR OLD.status <> 'open' OR NEW.status NOT IN ('dismissed', 'action_taken') THEN
      RAISE EXCEPTION 'Content report evidence and final resolutions are immutable' USING ERRCODE = '23514';
    END IF;
    IF NEW.resolved_at IS NULL OR NEW.resolved_at < NEW.created_at
       OR NEW.resolver_user_id IS NULL OR length(NEW.resolver_user_id) = 0
       OR NEW.resolution IS NULL OR length(btrim(NEW.resolution)) < 5 THEN
      RAISE EXCEPTION 'Content report resolutions require their actor, time and reason' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER community_content_report_state_guard BEFORE INSERT OR UPDATE ON community_content_report
  FOR EACH ROW EXECUTE FUNCTION swaybound_guard_content_report();

CREATE INDEX forum_post_publication_page_idx ON forum_post(linked_publication_id, created_at DESC, id DESC)
  WHERE deleted_at IS NULL AND hidden_at IS NULL;

COMMIT;
