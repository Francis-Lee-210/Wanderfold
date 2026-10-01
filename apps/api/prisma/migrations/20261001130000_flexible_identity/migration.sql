ALTER TABLE "user"
  ADD COLUMN "username" VARCHAR(30),
  ADD COLUMN "email_enabled" BOOLEAN NOT NULL DEFAULT true;

CREATE UNIQUE INDEX "user_username_key" ON "user"("username");
-- Provider and custom routes both normalize email before writing. Fail rather
-- than silently merge any historical identities that violate that invariant.
CREATE UNIQUE INDEX "user_email_normalized_key" ON "user"(lower("email"));
ALTER TABLE "user" ADD CONSTRAINT "user_username_format"
  CHECK ("username" IS NULL OR "username" ~ '^[a-z0-9][a-z0-9_.-]{2,29}$');
ALTER TABLE "user" ADD CONSTRAINT "user_email_normalized"
  CHECK ("email" = lower("email"));
ALTER TABLE "user" ADD CONSTRAINT "user_login_identifier"
  CHECK ("email_enabled" OR "username" IS NOT NULL);
ALTER TABLE "user" ADD CONSTRAINT "user_internal_email"
  CHECK (("email_enabled" AND "email" NOT LIKE '%@identity.swaybound.invalid') OR
    (NOT "email_enabled" AND NOT "email_verified" AND "email" ~ '^[a-f0-9]{64}@identity[.]swaybound[.]invalid$'));

CREATE TABLE "email_change" (
  "user_id" TEXT NOT NULL PRIMARY KEY REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "email" TEXT NOT NULL,
  "token_hash" CHAR(64) NOT NULL,
  "expires_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "email_change_normalized" CHECK ("email" = lower("email") AND "email" NOT LIKE '%@identity.swaybound.invalid'),
  CONSTRAINT "email_change_token_hash" CHECK ("token_hash" ~ '^[a-f0-9]{64}$')
);
CREATE UNIQUE INDEX "email_change_token_hash_key" ON "email_change"("token_hash");
