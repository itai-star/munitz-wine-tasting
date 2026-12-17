-- The people placed in shifts get a list of their own, apart from the work-hours employees.
CREATE TABLE "StaffMember" (
    "id" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "nameKey" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StaffMember_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "StaffMember_nameKey_key" ON "StaffMember"("nameKey");

-- Anyone already placed in a shift moves to the new list under the same id, so no placement is lost.
INSERT INTO "StaffMember" ("id", "fullName", "nameKey")
SELECT "id", "fullName", "nameKey" FROM "Employee"
WHERE "id" IN (SELECT "employeeId" FROM "ShiftAssignment");

ALTER TABLE "ShiftAssignment" DROP CONSTRAINT "ShiftAssignment_employeeId_fkey";
ALTER TABLE "ShiftAssignment" RENAME COLUMN "employeeId" TO "staffId";
ALTER INDEX "ShiftAssignment_employeeId_idx" RENAME TO "ShiftAssignment_staffId_idx";
ALTER TABLE "ShiftAssignment" ADD CONSTRAINT "ShiftAssignment_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "StaffMember"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
