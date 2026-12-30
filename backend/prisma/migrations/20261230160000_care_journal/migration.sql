CREATE TABLE "journal_entries" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "plantId" TEXT NOT NULL REFERENCES "plants"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "day" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "digest" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "journal_entries_plantId_digest_key" ON "journal_entries"("plantId", "digest");
CREATE INDEX "journal_entries_plantId_day_idx" ON "journal_entries"("plantId", "day");
