-- CreateTable
CREATE TABLE "FreshTankAllocation" (
    "id" TEXT NOT NULL,
    "finishedWineId" TEXT NOT NULL,
    "liters" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FreshTankAllocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ManualMixedBarrel" (
    "id" TEXT NOT NULL,
    "vintageId" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ManualMixedBarrel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ManualMixedBarrelPart" (
    "id" TEXT NOT NULL,
    "mixedId" TEXT NOT NULL,
    "variety" TEXT NOT NULL,
    "percent" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "ManualMixedBarrelPart_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlannedBarrelAssignment" (
    "id" TEXT NOT NULL,
    "vintageId" TEXT NOT NULL,
    "barrelId" TEXT NOT NULL,
    "variety" TEXT,
    "mixedId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlannedBarrelAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FreshTankAllocation_finishedWineId_key" ON "FreshTankAllocation"("finishedWineId");

-- CreateIndex
CREATE INDEX "ManualMixedBarrel_vintageId_idx" ON "ManualMixedBarrel"("vintageId");

-- CreateIndex
CREATE UNIQUE INDEX "ManualMixedBarrelPart_mixedId_variety_key" ON "ManualMixedBarrelPart"("mixedId", "variety");

-- CreateIndex
CREATE INDEX "PlannedBarrelAssignment_vintageId_idx" ON "PlannedBarrelAssignment"("vintageId");

-- CreateIndex
CREATE UNIQUE INDEX "PlannedBarrelAssignment_vintageId_barrelId_key" ON "PlannedBarrelAssignment"("vintageId", "barrelId");

-- AddForeignKey
ALTER TABLE "FreshTankAllocation" ADD CONSTRAINT "FreshTankAllocation_finishedWineId_fkey" FOREIGN KEY ("finishedWineId") REFERENCES "FinishedWine"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ManualMixedBarrel" ADD CONSTRAINT "ManualMixedBarrel_vintageId_fkey" FOREIGN KEY ("vintageId") REFERENCES "Vintage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ManualMixedBarrelPart" ADD CONSTRAINT "ManualMixedBarrelPart_mixedId_fkey" FOREIGN KEY ("mixedId") REFERENCES "ManualMixedBarrel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlannedBarrelAssignment" ADD CONSTRAINT "PlannedBarrelAssignment_vintageId_fkey" FOREIGN KEY ("vintageId") REFERENCES "Vintage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlannedBarrelAssignment" ADD CONSTRAINT "PlannedBarrelAssignment_barrelId_fkey" FOREIGN KEY ("barrelId") REFERENCES "Barrel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlannedBarrelAssignment" ADD CONSTRAINT "PlannedBarrelAssignment_mixedId_fkey" FOREIGN KEY ("mixedId") REFERENCES "ManualMixedBarrel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

