-- AlterTable
ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "service_provider" TEXT NOT NULL DEFAULT '';
