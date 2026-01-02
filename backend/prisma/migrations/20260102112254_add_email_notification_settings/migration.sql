-- AlterTable
ALTER TABLE "users" ADD COLUMN     "emailNotifications" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "notificationFrequency" TEXT NOT NULL DEFAULT 'daily',
ADD COLUMN     "notificationTime" INTEGER NOT NULL DEFAULT 9;
