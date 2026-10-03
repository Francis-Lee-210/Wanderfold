CREATE TABLE "mail_outbox" (
  "id" UUID PRIMARY KEY,
  "payload" TEXT,
  "state" TEXT NOT NULL DEFAULT 'pending',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "next_attempt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lease_until" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expires_at" TIMESTAMP(3) NOT NULL,
  "last_code" TEXT,
  CONSTRAINT "mail_outbox_state" CHECK ("state" IN ('pending', 'sent', 'failed', 'expired')),
  CONSTRAINT "mail_outbox_attempts" CHECK ("attempts" >= 0)
);
CREATE INDEX "mail_outbox_state_next_attempt_idx" ON "mail_outbox" ("state", "next_attempt");
