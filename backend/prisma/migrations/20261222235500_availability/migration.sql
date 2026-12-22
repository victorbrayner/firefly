-- CreateTable
CREATE TABLE "availability_days" (
    "weekday" SMALLINT NOT NULL,
    "ranges" JSONB NOT NULL,

    CONSTRAINT "availability_days_pkey" PRIMARY KEY ("weekday")
);

