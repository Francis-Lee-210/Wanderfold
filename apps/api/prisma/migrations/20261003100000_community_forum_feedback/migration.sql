BEGIN;

CREATE TABLE forum_post (
  id uuid PRIMARY KEY,
  author_user_id text NOT NULL REFERENCES "user"(id) ON DELETE RESTRICT,
  title varchar(120) NOT NULL,
  body varchar(10000) NOT NULL,
  linked_publication_id uuid REFERENCES publication(id) ON DELETE RESTRICT,
  linked_version_id uuid,
  request_id uuid NOT NULL,
  request_hash char(64) NOT NULL,
  revision integer NOT NULL DEFAULT 1,
  next_floor_number integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at timestamptz,
  hidden_at timestamptz,
  CONSTRAINT forum_post_link_pair CHECK ((linked_publication_id IS NULL) = (linked_version_id IS NULL)),
  CONSTRAINT forum_post_revision_positive CHECK (revision > 0),
  CONSTRAINT forum_post_floor_positive CHECK (next_floor_number > 0),
  CONSTRAINT forum_post_author_request_unique UNIQUE(author_user_id, request_id),
  CONSTRAINT forum_post_linked_version_fk FOREIGN KEY(linked_version_id, linked_publication_id)
    REFERENCES publication_version(id, publication_id) ON DELETE RESTRICT
);
CREATE INDEX forum_post_deleted_at_hidden_at_created_at_id_idx ON forum_post(deleted_at, hidden_at, created_at, id);

CREATE TABLE forum_comment (
  id uuid PRIMARY KEY,
  post_id uuid NOT NULL REFERENCES forum_post(id) ON DELETE CASCADE,
  author_user_id text REFERENCES "user"(id) ON DELETE SET NULL,
  floor_number integer NOT NULL,
  reply_to_comment_id uuid,
  body varchar(3000) NOT NULL,
  request_id uuid NOT NULL,
  request_hash char(64) NOT NULL,
  revision integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at timestamptz,
  hidden_at timestamptz,
  CONSTRAINT forum_comment_floor_positive CHECK (floor_number > 0),
  CONSTRAINT forum_comment_revision_positive CHECK (revision > 0),
  CONSTRAINT forum_comment_post_floor_unique UNIQUE(post_id, floor_number),
  CONSTRAINT forum_comment_id_post_unique UNIQUE(id, post_id),
  CONSTRAINT forum_comment_reply_same_post_fk FOREIGN KEY(reply_to_comment_id, post_id)
    REFERENCES forum_comment(id, post_id) ON DELETE RESTRICT
);
CREATE UNIQUE INDEX forum_comment_author_user_id_post_id_request_id_key ON forum_comment(author_user_id, post_id, request_id);
CREATE INDEX forum_comment_post_id_floor_number_idx ON forum_comment(post_id, floor_number);

CREATE TABLE map_vote (
  publication_id uuid NOT NULL REFERENCES publication(id) ON DELETE CASCADE,
  voter_user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(publication_id, voter_user_id)
);
CREATE INDEX map_vote_publication_id_created_at_idx ON map_vote(publication_id, created_at);

CREATE TABLE player_map_review (
  id uuid PRIMARY KEY,
  publication_id uuid NOT NULL REFERENCES publication(id) ON DELETE CASCADE,
  version_id uuid NOT NULL,
  reviewer_user_id text REFERENCES "user"(id) ON DELETE SET NULL,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body varchar(2000) NOT NULL,
  revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at timestamptz,
  hidden_at timestamptz,
  CONSTRAINT player_map_review_version_fk FOREIGN KEY(version_id, publication_id)
    REFERENCES publication_version(id, publication_id) ON DELETE CASCADE,
  CONSTRAINT player_map_review_identity_unique UNIQUE(version_id, reviewer_user_id)
);
CREATE INDEX player_map_review_version_id_deleted_at_hidden_at_created_a_idx ON player_map_review(version_id, deleted_at, hidden_at, created_at, id);

CREATE TABLE community_content_report (
  id uuid PRIMARY KEY,
  reporter_user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  post_id uuid REFERENCES forum_post(id) ON DELETE CASCADE,
  comment_id uuid REFERENCES forum_comment(id) ON DELETE CASCADE,
  player_review_id uuid REFERENCES player_map_review(id) ON DELETE CASCADE,
  reason varchar(40) NOT NULL,
  details varchar(1000) NOT NULL,
  status varchar(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'dismissed', 'action_taken')),
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at timestamptz,
  resolver_user_id text,
  resolution varchar(1000),
  CONSTRAINT community_content_report_one_target CHECK (
    num_nonnulls(post_id, comment_id, player_review_id) = 1
  )
);
CREATE INDEX community_content_report_status_created_at_id_idx ON community_content_report(status, created_at, id);
CREATE UNIQUE INDEX community_post_report_open_unique ON community_content_report(reporter_user_id, post_id) WHERE status = 'open' AND post_id IS NOT NULL;
CREATE UNIQUE INDEX community_comment_report_open_unique ON community_content_report(reporter_user_id, comment_id) WHERE status = 'open' AND comment_id IS NOT NULL;
CREATE UNIQUE INDEX community_review_report_open_unique ON community_content_report(reporter_user_id, player_review_id) WHERE status = 'open' AND player_review_id IS NOT NULL;

CREATE TABLE community_moderation_event (
  id uuid PRIMARY KEY,
  actor_user_id text NOT NULL,
  post_id uuid REFERENCES forum_post(id) ON DELETE CASCADE,
  comment_id uuid REFERENCES forum_comment(id) ON DELETE CASCADE,
  player_review_id uuid REFERENCES player_map_review(id) ON DELETE CASCADE,
  action varchar(20) NOT NULL CHECK (action IN ('hidden', 'restored')),
  reason varchar(1000) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT community_moderation_event_one_target CHECK (
    num_nonnulls(post_id, comment_id, player_review_id) = 1
  )
);
CREATE INDEX community_moderation_event_post_id_created_at_idx ON community_moderation_event(post_id, created_at);
CREATE INDEX community_moderation_event_comment_id_created_at_idx ON community_moderation_event(comment_id, created_at);
CREATE INDEX community_moderation_event_player_review_id_created_at_idx ON community_moderation_event(player_review_id, created_at);

CREATE TABLE community_ranking_snapshot (
  id uuid PRIMARY KEY,
  sort varchar(10) NOT NULL CHECK (sort IN ('votes', 'rating')),
  items jsonb NOT NULL CHECK (jsonb_typeof(items) = 'array' AND jsonb_array_length(items) <= 200),
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at timestamptz NOT NULL
);
CREATE INDEX community_ranking_snapshot_expires_at_idx ON community_ranking_snapshot(expires_at);

COMMIT;
