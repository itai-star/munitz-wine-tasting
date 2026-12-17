"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import type { Prisma } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import { shekelsToAgorot } from "@/lib/vineyard-excel"
import { MAX_HOURLY_COST_SHEKELS, MAX_MONTH_HOURS, MAX_YEAR, MIN_YEAR, cleanName, employeeNameKey } from "@/lib/work-hours"
import { requirePermission } from "@/server/auth/guards"
import { ok, err } from "@/types"
import type { Result } from "@/types"

const PAGE_PATH = "/admin/work-hours"

const EmployeeSchema = z.object({
  id: z.string().min(1).nullable(),
  fullName: z.string().trim().min(2, "נא להזין שם מלא").max(80, "השם ארוך מדי"),
  costShekels: z.number().positive("נא להזין עלות לשעה").max(MAX_HOURLY_COST_SHEKELS, "העלות לשעה גבוהה מדי"),
  applyToPast: z.boolean(),
})

const MonthSchema = z.object({
  year: z.number().int().min(MIN_YEAR).max(MAX_YEAR),
  month: z.number().int().min(1).max(12),
  rows: z
    .array(z.object({ employeeId: z.string().min(1), hours: z.number().min(0).max(MAX_MONTH_HOURS).nullable() }))
    .max(500),
})

function invalid(message: string): Result<never> {
  return err({ code: "VALIDATION", message })
}

export async function saveEmployee(input: z.input<typeof EmployeeSchema>): Promise<Result<null>> {
  await requirePermission("WORK_HOURS")
  const parsed = EmployeeSchema.safeParse(input)
  if (!parsed.success) return invalid(parsed.error.issues[0].message)

  const { id, applyToPast } = parsed.data
  const fullName = cleanName(parsed.data.fullName)
  const nameKey = employeeNameKey(fullName)
  const hourlyCostAgorot = shekelsToAgorot(parsed.data.costShekels)

  const same = await prisma.employee.findUnique({ where: { nameKey }, select: { id: true } })
  if (same && same.id !== id) return err({ code: "DUPLICATE", message: "כבר קיים עובד בשם הזה" })

  if (id === null) {
    await prisma.employee.create({ data: { fullName, nameKey, hourlyCostAgorot } })
  } else {
    await prisma.$transaction([
      prisma.employee.update({ where: { id }, data: { fullName, nameKey, hourlyCostAgorot } }),
      ...(applyToPast ? [prisma.workHoursEntry.updateMany({ where: { employeeId: id }, data: { hourlyCostAgorot } })] : []),
    ])
  }

  revalidatePath(PAGE_PATH)
  return ok(null)
}

export async function setEmployeeActive(id: string, isActive: boolean): Promise<Result<null>> {
  await requirePermission("WORK_HOURS")
  await prisma.employee.update({ where: { id }, data: { isActive } })
  revalidatePath(PAGE_PATH)
  return ok(null)
}

// Only an employee with no reported hours and no shifts can be removed; the others are set aside, so the history stays.
export async function deleteEmployee(id: string): Promise<Result<null>> {
  await requirePermission("WORK_HOURS")
  const reported = await prisma.workHoursEntry.count({ where: { employeeId: id } })
  if (reported > 0) return invalid("לעובד יש שעות מדווחות, ולכן אפשר רק להעביר אותו ללא פעיל")
  const scheduled = await prisma.shiftAssignment.count({ where: { employeeId: id } })
  if (scheduled > 0) return invalid("העובד משובץ במשמרות, ולכן אפשר רק להעביר אותו ללא פעיל")
  await prisma.employee.delete({ where: { id } })
  revalidatePath(PAGE_PATH)
  return ok(null)
}

// The month form sends every listed employee; an empty field removes the report of that month.
export async function saveMonthHours(input: z.input<typeof MonthSchema>): Promise<Result<{ saved: number }>> {
  await requirePermission("WORK_HOURS")
  const parsed = MonthSchema.safeParse(input)
  if (!parsed.success) return invalid(`מספר השעות חייב להיות בין 0 ל-${MAX_MONTH_HOURS}`)

  const { year, month, rows } = parsed.data
  const employees = await prisma.employee.findMany({
    where: { id: { in: rows.map((row) => row.employeeId) } },
    select: { id: true, hourlyCostAgorot: true },
  })
  const rates = new Map(employees.map((employee) => [employee.id, employee.hourlyCostAgorot]))

  const writes = rows.flatMap(({ employeeId, hours }): Prisma.PrismaPromise<unknown>[] => {
    const rate = rates.get(employeeId)
    if (rate === undefined) return []
    if (hours === null || hours === 0) return [prisma.workHoursEntry.deleteMany({ where: { employeeId, year, month } })]
    return [
      prisma.workHoursEntry.upsert({
        where: { employeeId_year_month: { employeeId, year, month } },
        create: { employeeId, year, month, hours, hourlyCostAgorot: rate },
        update: { hours },
      }),
    ]
  })
  await prisma.$transaction(writes)

  revalidatePath(PAGE_PATH)
  return ok({ saved: rows.filter((row) => row.hours !== null && row.hours > 0).length })
}
