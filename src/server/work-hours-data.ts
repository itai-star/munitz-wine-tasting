import { prisma } from "@/lib/prisma"
import type { EmployeeRow, HoursRow } from "@/lib/work-hours"

export type WorkHoursData = { employees: EmployeeRow[]; entries: HoursRow[] }

export async function loadWorkHours(): Promise<WorkHoursData> {
  const [employees, entries] = await Promise.all([
    prisma.employee.findMany({
      orderBy: { fullName: "asc" },
      select: { id: true, fullName: true, hourlyCostAgorot: true, isActive: true },
    }),
    prisma.workHoursEntry.findMany({
      select: { employeeId: true, year: true, month: true, hours: true, hourlyCostAgorot: true },
    }),
  ])
  return { employees, entries }
}
