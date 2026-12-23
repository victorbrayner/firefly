-- AlterTable
ALTER TABLE "google_accounts" ADD COLUMN     "can_backup" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "backups" (
    "day" DATE NOT NULL,
    "saved_at" TIMESTAMPTZ(3),
    "warned_at" TIMESTAMPTZ(3),

    CONSTRAINT "backups_pkey" PRIMARY KEY ("day")
);
