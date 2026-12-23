-- CreateEnum
CREATE TYPE "attendance" AS ENUM ('attended', 'noshow');

-- AlterTable
ALTER TABLE "meetings" ADD COLUMN     "attendance" "attendance";

-- CreateTable
CREATE TABLE "booking_attempts" (
    "id" UUID NOT NULL,
    "origin" CHAR(64) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "booking_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "booking_attempts_origin_created_at_idx" ON "booking_attempts"("origin", "created_at");

