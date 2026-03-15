-- CreateTable
CREATE TABLE "growth_photos" (
    "id" TEXT NOT NULL,
    "plantId" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "note" TEXT,
    "takenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "growth_photos_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "growth_photos" ADD CONSTRAINT "growth_photos_plantId_fkey" FOREIGN KEY ("plantId") REFERENCES "plants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
