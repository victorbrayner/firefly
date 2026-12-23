-- CreateTable
CREATE TABLE "meetings" (
    "id" UUID NOT NULL,
    "starts_at" TIMESTAMPTZ(3) NOT NULL,
    "ends_at" TIMESTAMPTZ(3) NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "answers" JSONB NOT NULL,
    "meet_link" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "meetings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "meetings_email_idx" ON "meetings"("email");


-- Dois encontros nunca ocupam o mesmo período, mesmo com pedidos simultâneos.
ALTER TABLE "meetings" ADD CONSTRAINT "meetings_no_overlap"
    EXCLUDE USING gist (tstzrange("starts_at", "ends_at") WITH &&);
