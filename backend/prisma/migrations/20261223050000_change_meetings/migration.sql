-- AlterTable
ALTER TABLE "meetings" ADD COLUMN     "canceled_at" TIMESTAMPTZ(3),
ADD COLUMN     "revision" INTEGER NOT NULL DEFAULT 0;


-- Um encontro cancelado deixa de ocupar o horário.
ALTER TABLE "meetings" DROP CONSTRAINT "meetings_no_overlap",
    ADD CONSTRAINT "meetings_no_overlap"
    EXCLUDE USING gist (tstzrange("starts_at", "ends_at") WITH &&) WHERE ("canceled_at" IS NULL);
