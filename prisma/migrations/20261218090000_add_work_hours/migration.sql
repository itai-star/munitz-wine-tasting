-- AlterEnum
ALTER TYPE "Permission" ADD VALUE 'WORK_HOURS';

-- CreateTable
CREATE TABLE "Employee" (
    "id" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "nameKey" TEXT NOT NULL,
    "hourlyCostAgorot" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Employee_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkHoursEntry" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "hours" DOUBLE PRECISION NOT NULL,
    "hourlyCostAgorot" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WorkHoursEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Employee_nameKey_key" ON "Employee"("nameKey");

-- CreateIndex
CREATE INDEX "WorkHoursEntry_year_month_idx" ON "WorkHoursEntry"("year", "month");

-- CreateIndex
CREATE UNIQUE INDEX "WorkHoursEntry_employeeId_year_month_key" ON "WorkHoursEntry"("employeeId", "year", "month");

-- AddForeignKey
ALTER TABLE "WorkHoursEntry" ADD CONSTRAINT "WorkHoursEntry_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

