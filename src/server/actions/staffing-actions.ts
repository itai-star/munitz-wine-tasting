"use server"

import { randomUUID } from "node:crypto"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { isTimeOfDay, parseDayKey } from "@/lib/calendar-events"
import { MAX_EVENT_DAYS, MAX_SHIFTS_PER_DAY, MAX_SHIFT_NAME } from "@/lib/staffing"
import { cleanName, employeeNameKey } from "@/lib/work-hours"
import { requirePermission } from "@/server/auth/guards"
import { ok, err } from "@/types"
import type { Result } from "@/types"

const PAGES = ["/admin/staffing", "/admin/events", "/admin/work-hours"]
const TRANSACTION_TIMEOUT_MS = 20_000

const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .transform((value) => value || null)

const optionalTime = z
  .string()
  .refine((value) => value === "" || isTimeOfDay(value), "השעה צריכה להיות בפורמט שעות ודקות")
  .transform((value) => value || null)

const ShiftSchema = z.object({
  name: optionalText(MAX_SHIFT_NAME, "שם המשמרת ארוך מדי"),
  startTime: optionalTime,
  endTime: optionalTime,
  staffIds: z.array(z.string().min(1)).max(100),
})

const DaySchema = z.object({
  eventId: z.string().min(1).nullable(),
  date: z.string().refine((value) => parseDayKey(value) !== null, "יש לבחור תאריך תקין לכל יום"),
  shifts: z.array(ShiftSchema).max(MAX_SHIFTS_PER_DAY, "יותר מדי משמרות ביום אחד"),
})

const EventSchema = z.object({
  baseEventId: z.string().min(1).nullable(),
  categoryId: z.string().min(1, "יש לבחור קטגוריה"),
  details: z.string().trim().min(1, "יש להזין את פרטי האירוע").max(500, "פרטי האירוע ארוכים מדי"),
  city: optionalText(60, "שם העיר ארוך מדי"),
  street: optionalText(60, "שם הרחוב ארוך מדי"),
  days: z.array(DaySchema).min(1, "צריך לפחות תאריך אחד").max(MAX_EVENT_DAYS, "יותר מדי תאריכים"),
  removedEventIds: z.array(z.string().min(1)).max(MAX_EVENT_DAYS),
})

type EventInput = z.output<typeof EventSchema>

function revalidate(): void {
  for (const page of PAGES) revalidatePath(page)
}

function invalid(message: string): Result<never> {
  return err({ code: "VALIDATION", message })
}

function shiftsOf(day: EventInput["days"][number]) {
  return day.shifts.map((shift, sortOrder) => ({
    name: shift.name,
    startTime: shift.startTime,
    endTime: shift.endTime,
    sortOrder,
    assignments: { create: Array.from(new Set(shift.staffIds), (employeeId) => ({ employeeId })) },
  }))
}

// Saves every day of an event to the calendar, with its shifts. A day taken off the list leaves the calendar.
async function writeEvent(input: EventInput): Promise<Result<{ eventId: string }>> {
  const base = input.baseEventId ? await prisma.calendarEvent.findUnique({ where: { id: input.baseEventId } }) : null
  if (input.baseEventId && !base) return invalid("האירוע כבר לא קיים בלוח. יש לרענן את הדף")

  const own = !base ? [] : await prisma.calendarEvent.findMany({ where: base.seriesId ? { seriesId: base.seriesId } : { id: base.id }, select: { id: true } })
  const ownIds = new Set(own.map((event) => event.id))
  const mentioned = [...input.days.map((day) => day.eventId), ...input.removedEventIds].filter((id): id is string => id !== null)
  if (mentioned.some((id) => !ownIds.has(id))) return invalid("האירוע השתנה בינתיים. יש לרענן את הדף")

  const staffIds = Array.from(new Set(input.days.flatMap((day) => day.shifts.flatMap((shift) => shift.staffIds))))
  if ((await prisma.employee.count({ where: { id: { in: staffIds } } })) !== staffIds.length) {
    return invalid("אחד מאנשי הצוות כבר לא קיים. יש לרענן את הדף")
  }

  const { categoryId, details, city, street } = input
  const fields = { categoryId, details, city, street }
  // Days that already exist keep their own wording unless that field was changed here.
  const changed = !base
    ? fields
    : {
        categoryId: categoryId === base.categoryId ? undefined : categoryId,
        details: details === base.details ? undefined : details,
        city: city === base.city ? undefined : city,
        street: street === base.street ? undefined : street,
      }
  const seriesId = base?.seriesId ?? randomUUID()

  const savedIds = await prisma.$transaction(
    async (tx) => {
      await tx.calendarEvent.deleteMany({ where: { id: { in: input.removedEventIds } } })
      const ids: string[] = []
      for (const day of input.days) {
        const date = parseDayKey(day.date) as Date
        const saved = day.eventId
          ? await tx.calendarEvent.update({
              where: { id: day.eventId },
              data: { ...changed, date, seriesId, shifts: { deleteMany: {}, create: shiftsOf(day) } },
            })
          : await tx.calendarEvent.create({ data: { ...fields, date, seriesId, shifts: { create: shiftsOf(day) } } })
        ids.push(saved.id)
      }
      return ids
    },
    { timeout: TRANSACTION_TIMEOUT_MS },
  )
  return ok({ eventId: savedIds[0] })
}

export async function saveStaffedEvent(input: z.input<typeof EventSchema>): Promise<Result<{ eventId: string }>> {
  await requirePermission("EVENTS")
  const parsed = EventSchema.safeParse(input)
  if (!parsed.success) return invalid(parsed.error.errors[0].message)
  const dates = parsed.data.days.map((day) => day.date)
  if (new Set(dates).size !== dates.length) return invalid("אותו תאריך מופיע פעמיים")

  try {
    const result = await writeEvent(parsed.data)
    if (result.success) revalidate()
    return result
  } catch (error) {
    console.error("saveStaffedEvent failed", { eventId: parsed.data.baseEventId, days: dates.length }, error)
    return err({ code: "SERVER_ERROR", message: "שגיאה בשמירת האירוע" })
  }
}

// A new person joins with no hourly cost; it is set on the work-hours screen.
export async function addStaffMember(name: string): Promise<Result<null>> {
  await requirePermission("EVENTS")
  const fullName = cleanName(String(name))
  if (fullName.length < 2 || fullName.length > 80) return invalid("נא להזין שם מלא")

  const nameKey = employeeNameKey(fullName)
  const existing = await prisma.employee.findUnique({ where: { nameKey }, select: { id: true, isActive: true } })
  if (existing?.isActive) return err({ code: "DUPLICATE", message: "איש צוות בשם הזה כבר ברשימה" })
  if (existing) await prisma.employee.update({ where: { id: existing.id }, data: { isActive: true } })
  else await prisma.employee.create({ data: { fullName, nameKey, hourlyCostAgorot: 0 } })

  revalidate()
  return ok(null)
}

// Someone with a history of shifts or hours is set aside and not erased, so that history stays.
export async function removeStaffMember(id: string): Promise<Result<null>> {
  await requirePermission("EVENTS")
  const [shifts, hours] = await Promise.all([
    prisma.shiftAssignment.count({ where: { employeeId: id } }),
    prisma.workHoursEntry.count({ where: { employeeId: id } }),
  ])
  if (shifts + hours > 0) await prisma.employee.updateMany({ where: { id }, data: { isActive: false } })
  else await prisma.employee.deleteMany({ where: { id } })

  revalidate()
  return ok(null)
}
