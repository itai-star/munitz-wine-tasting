"use server"

import { revalidatePath } from "next/cache"
import type { Prisma } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import { shekelsToAgorot } from "@/lib/vineyard-excel"
import { MAX_YEAR, MIN_YEAR, MONTHS, employeeNameKey } from "@/lib/work-hours"
import { requirePermission } from "@/server/auth/guards"
import { parseEmployeesFile, parseMonthHoursFile, parseYearHoursFile } from "@/server/work-hours-excel"
import type { ParsedFile, ParsedHours, RowError } from "@/server/work-hours-excel"
import { ok, err } from "@/types"
import type { Result } from "@/types"

const MAX_FILE_BYTES = 10 * 1024 * 1024
const PAGE_PATH = "/admin/work-hours"
const UNREADABLE = "לא ניתן לקרוא את הקובץ, יש לוודא שזה קובץ xlsx תקין"
const NO_COLUMNS = "לא נמצאו בקובץ העמודות הנדרשות. אפשר להוריד קובץ לדוגמה ולמלא אותו"

export type ImportSummary = { created: number; updated: number; errors: RowError[] }

function invalid(message: string): Result<never> {
  return err({ code: "VALIDATION", message })
}

async function readFile<T>(formData: FormData, parse: (data: ArrayBuffer) => Promise<ParsedFile<T>>): Promise<Result<ParsedFile<T>>> {
  const file = formData.get("file")
  if (!(file instanceof File)) return invalid("לא נבחר קובץ")
  if (!file.name.toLowerCase().endsWith(".xlsx")) return invalid("יש לבחור קובץ אקסל בפורמט xlsx")
  if (file.size > MAX_FILE_BYTES) return invalid("הקובץ גדול מדי (עד 10MB)")

  let parsed: ParsedFile<T>
  try {
    parsed = await parse(await file.arrayBuffer())
  } catch {
    return invalid(UNREADABLE)
  }
  return parsed.foundSheets === 0 ? invalid(NO_COLUMNS) : ok(parsed)
}

// New names are added and known names get the new cost. Months already reported keep the cost they had.
export async function importEmployees(formData: FormData): Promise<Result<ImportSummary>> {
  await requirePermission("WORK_HOURS")
  const file = await readFile(formData, parseEmployeesFile)
  if (!file.success) return file

  const existing = new Set((await prisma.employee.findMany({ select: { nameKey: true } })).map((employee) => employee.nameKey))
  const writes = file.data.rows.map(({ fullName, costShekels }) => {
    const nameKey = employeeNameKey(fullName)
    const hourlyCostAgorot = shekelsToAgorot(costShekels)
    return prisma.employee.upsert({
      where: { nameKey },
      create: { fullName, nameKey, hourlyCostAgorot },
      update: { hourlyCostAgorot, isActive: true },
    })
  })
  await prisma.$transaction(writes)

  const updated = file.data.rows.filter((row) => existing.has(employeeNameKey(row.fullName))).length
  revalidatePath(PAGE_PATH)
  return ok({ created: file.data.rows.length - updated, updated, errors: file.data.errors })
}

export async function importMonthHours(year: number, month: number, formData: FormData): Promise<Result<ImportSummary>> {
  await requirePermission("WORK_HOURS")
  if (!isYear(year) || !MONTHS.includes(month)) return invalid("יש לבחור חודש ושנה")
  const file = await readFile(formData, (data) => parseMonthHoursFile(data, month))
  return file.success ? saveImportedHours(year, file.data) : file
}

export async function importYearHours(year: number, formData: FormData): Promise<Result<ImportSummary>> {
  await requirePermission("WORK_HOURS")
  if (!isYear(year)) return invalid("יש לבחור שנה")
  const file = await readFile(formData, (data) => parseYearHoursFile(data, year))
  return file.success ? saveImportedHours(year, file.data) : file
}

function isYear(year: number): boolean {
  return Number.isInteger(year) && year >= MIN_YEAR && year <= MAX_YEAR
}

// A month in the file replaces what was reported for it. A cost in the file is the cost of that month;
// without one, a month keeps its cost and a new month takes the employee's current cost.
async function saveImportedHours(year: number, file: ParsedFile<ParsedHours>): Promise<Result<ImportSummary>> {
  const [employees, existing] = await Promise.all([
    prisma.employee.findMany({ select: { id: true, nameKey: true, hourlyCostAgorot: true } }),
    prisma.workHoursEntry.findMany({ where: { year }, select: { employeeId: true, month: true } }),
  ])
  const byName = new Map(employees.map((employee) => [employee.nameKey, employee]))
  const reported = new Set(existing.map((entry) => `${entry.employeeId}|${entry.month}`))

  const errors = [...file.errors]
  const unknown = new Set<string>()
  let updated = 0
  let created = 0

  const writes = file.rows.flatMap((row): Prisma.PrismaPromise<unknown>[] => {
    const employee = byName.get(employeeNameKey(row.fullName))
    if (!employee) {
      if (!unknown.has(row.fullName)) {
        errors.push({ sheet: row.sheet, row: row.row, message: `${row.fullName} לא נמצא ברשימת העובדים. יש להוסיף אותו ולייבא שוב` })
        unknown.add(row.fullName)
      }
      return []
    }
    const where = { employeeId_year_month: { employeeId: employee.id, year, month: row.month } }
    if (row.hours === 0) return [prisma.workHoursEntry.deleteMany({ where: { employeeId: employee.id, year, month: row.month } })]
    if (reported.has(`${employee.id}|${row.month}`)) updated += 1
    else created += 1
    const cost = row.costShekels === null ? null : shekelsToAgorot(row.costShekels)
    return [
      prisma.workHoursEntry.upsert({
        where,
        create: { employeeId: employee.id, year, month: row.month, hours: row.hours, hourlyCostAgorot: cost ?? employee.hourlyCostAgorot },
        update: cost === null ? { hours: row.hours } : { hours: row.hours, hourlyCostAgorot: cost },
      }),
    ]
  })
  await prisma.$transaction(writes)

  revalidatePath(PAGE_PATH)
  return ok({ created, updated, errors })
}
