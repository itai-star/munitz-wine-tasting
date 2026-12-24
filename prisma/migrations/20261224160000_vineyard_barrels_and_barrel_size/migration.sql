-- DropIndex
DROP INDEX "ManualMixedBarrelPart_mixedId_variety_key";

-- AlterTable
ALTER TABLE "ManualMixedBarrelPart" ADD COLUMN     "blockId" TEXT;

-- AlterTable
ALTER TABLE "Barrel" ADD COLUMN     "liters" INTEGER NOT NULL DEFAULT 225;

-- CreateIndex
CREATE INDEX "ManualMixedBarrelPart_blockId_idx" ON "ManualMixedBarrelPart"("blockId");

-- CreateIndex
CREATE UNIQUE INDEX "ManualMixedBarrelPart_mixedId_variety_blockId_key" ON "ManualMixedBarrelPart"("mixedId", "variety", "blockId");

-- AddForeignKey
ALTER TABLE "ManualMixedBarrelPart" ADD CONSTRAINT "ManualMixedBarrelPart_blockId_fkey" FOREIGN KEY ("blockId") REFERENCES "VineyardBlock"("id") ON DELETE SET NULL ON UPDATE CASCADE;

