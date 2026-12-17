import { prisma } from "@/lib/prisma"
import { addDays, formatDayShort, parseDayKey, toDayKey, yearOf } from "@/lib/calendar-events"
import type { DayKey } from "@/lib/calendar-events"
import type { EventChoice, EventDraft, StaffMember } from "@/lib/staffing"

const PAST_DAYS_LISTED = 60
const LABEL_DETAILS = 40

// The people of the work-hours list. Their hourly cost is deliberately not read here.
export async function loadStaff(): Promise<StaffMember[]> {
  const employees = await prisma.employee.findMany({ select: { id: true, fullName: true, isActive: true }, orderBy: { fullName: "asc" } })
  return employees.map((employee) => ({ id: employee.id, name: employee.fullName, isActive: employee.isActive }))
}

// An event with all its days, ready for editing.
export async function loadEventDraft(eventId: string): Promise<EventDraft | null> {
  const base = await prisma.calendarEvent.findUnique({ where: { id: eventId } })
  if (!base) return null

  const days = await prisma.calendarEvent.findMany({
    where: base.seriesId ? { seriesId: base.seriesId } : { id: base.id },
    include: { shifts: { orderBy: { sortOrder: "asc" }, include: { assignments: { select: { employeeId: true } } } } },
    orderBy: { date: "asc" },
  })

  return {
    baseEventId: base.id,
    categoryId: base.categoryId,
    details: base.details,
    city: base.city ?? "",
    street: base.street ?? "",
    days: days.map((day) => ({
      key: day.id,
      eventId: day.id,
      date: toDayKey(day.date),
      cancelled: day.cancelledAt !== null,
      shifts: day.shifts.map((shift) => ({
        key: shift.id,
        name: shift.name ?? "",
        startTime: shift.startTime ?? "",
        endTime: shift.endTime ?? "",
        staffIds: shift.assignments.map((assignment) => assignment.employeeId),
      })),
    })),
  }
}

// The events that can be picked for staffing: recent and coming ones, one line for all the days of an event.
export async function loadEventChoices(today: DayKey): Promise<EventChoice[]> {
  const from = parseDayKey(addDays(today, -PAST_DAYS_LISTED))
  const events = await prisma.calendarEvent.findMany({
    where: { cancelledAt: null, ...(from ? { date: { gte: from } } : {}) },
    select: { id: true, seriesId: true, date: true, details: true, category: { select: { name: true } } },
    orderBy: [{ date: "asc" }, { createdAt: "asc" }],
  })

  const series = new Map<string, { first: (typeof events)[number]; days: number }>()
  for (const event of events) {
    const key = event.seriesId ?? event.id
    const found = series.get(key)
    if (found) found.days += 1
    else series.set(key, { first: event, days: 1 })
  }

  return Array.from(series.values(), ({ first, days }) => {
    const date = toDayKey(first.date)
    const details = first.details.length > LABEL_DETAILS ? `${first.details.slice(0, LABEL_DETAILS)}…` : first.details
    const length = days > 1 ? ` (${days} תאריכים)` : ""
    return { id: first.id, label: `${formatDayShort(date)} ${yearOf(date)} · ${first.category.name} · ${details}${length}` }
  })
}
