-- Admin kick blocks invite rejoin until explicitly restored.
ALTER TABLE "Member" ADD COLUMN "blockedFromRejoin" BOOLEAN NOT NULL DEFAULT false;
