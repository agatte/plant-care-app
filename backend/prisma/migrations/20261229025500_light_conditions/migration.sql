-- Existing plants have unknown conditions until the owner supplies them.
ALTER TABLE "plants"
    ADD COLUMN "lightSource" TEXT CHECK ("lightSource" IN ('window', 'mixed', 'grow')),
    ADD COLUMN "growLightHours" DOUBLE PRECISION,
    ADD COLUMN "soilMix" TEXT CHECK ("soilMix" IN ('fast', 'retentive')),
    ADD CONSTRAINT "plants_growLightHours_check" CHECK (
        "growLightHours" IS NULL OR (
            "lightSource" IS NOT NULL AND "lightSource" IN ('mixed', 'grow')
            AND "growLightHours" BETWEEN 0 AND 24
        )
    );
