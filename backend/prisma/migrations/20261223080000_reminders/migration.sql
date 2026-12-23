-- AlterTable
ALTER TABLE "meetings" ADD COLUMN     "reminded_day_at" TIMESTAMPTZ(3),
ADD COLUMN     "reminded_hour_at" TIMESTAMPTZ(3);
