-- CreateTable
CREATE TABLE "released_months" (
    "month" CHAR(7) NOT NULL,
    "released_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "released_months_pkey" PRIMARY KEY ("month")
);

