import { prisma } from "@/lib/prisma"
import type { EmployeeRow, HoursRow } from "@/lib/work-hours"

// scheduledIds are the employees placed in event shifts.
export type WorkHoursData = { employees: EmployeeRow[]; entries: HoursRow[]; scheduledIds: string[] }

export async function loadWorkHours(): Promise<WorkHoursData> {
  const [employees, entries, scheduled] = await Promise.all([
    prisma.employee.findMany({
      orderBy: { fullName: "asc" },
      select: { id: true, fullName: true, hourlyCostAgorot: true, isActive: true },
    }),
    prisma.workHoursEntry.findMany({
      select: { employeeId: true, year: true, month: true, hours: true, hourlyCostAgorot: true },
    }),
    prisma.shiftAssignment.findMany({ distinct: ["employeeId"], select: { employeeId: true } }),
  ])
  return { employees, entries, scheduledIds: scheduled.map((assignment) => assignment.employeeId) }
}
