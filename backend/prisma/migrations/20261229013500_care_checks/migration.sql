ALTER TABLE "plants" ADD COLUMN "wateringOverrideDays" INTEGER
    CHECK ("wateringOverrideDays" BETWEEN 1 AND 90);

-- Old releases shared a field for defaults and accepted suggestions. Preserve
-- a possible saved choice only when there is a matching suggestion for this pot.
UPDATE "plants" AS p SET "wateringOverrideDays" = p."baseWateringFrequency"
WHERE p."baseWateringFrequency" BETWEEN 1 AND 90 AND EXISTS (
    SELECT 1 FROM "health_checks" AS h
    WHERE h."plantId" = p."id"
      AND h."suggestedWateringFrequencyDays" = p."baseWateringFrequency"
);

CREATE TABLE "moisture_readings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "plantId" TEXT NOT NULL REFERENCES "plants"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "observedAt" TIMESTAMP(3) NOT NULL,
    "method" TEXT NOT NULL,
    "condition" TEXT CHECK ("condition" IN ('dry', 'damp', 'wet')),
    "value" DOUBLE PRECISION,
    "unit" TEXT,
    "depthInches" DOUBLE PRECISION CHECK ("depthInches" BETWEEN 0 AND 60),
    "temperatureF" DOUBLE PRECISION CHECK ("temperatureF" BETWEEN -50 AND 150),
    "humidityPercent" DOUBLE PRECISION CHECK ("humidityPercent" BETWEEN 0 AND 100),
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (("method" = 'touch' AND "condition" IS NOT NULL AND "value" IS NULL AND "unit" IS NULL)
        OR ("method" = 'meter' AND "unit" IS NOT NULL AND "unit" = '1-10' AND "value" IS NOT NULL AND "value" BETWEEN 1 AND 10)
        OR ("method" = 'sensor' AND "unit" IS NOT NULL AND "unit" = '%' AND "value" IS NOT NULL AND "value" BETWEEN 0 AND 100))
);

CREATE INDEX "moisture_readings_plantId_observedAt_idx" ON "moisture_readings"("plantId", "observedAt");
