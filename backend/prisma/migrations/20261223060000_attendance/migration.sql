-- AlterTable
ALTER TABLE "meetings" ADD COLUMN     "attendance_at" TIMESTAMPTZ(3),
ADD COLUMN     "forgiven_at" TIMESTAMPTZ(3);
