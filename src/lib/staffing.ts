import { addDays, parseDayKey } from "@/lib/calendar-events"
import type { DayKey } from "@/lib/calendar-events"

export const MAX_EVENT_DAYS = 60
export const MAX_SHIFTS_PER_DAY = 12
export const MAX_SHIFT_NAME = 40

export type StaffMember = { id: string; name: string; isActive: boolean }

export type ShiftDraft = { key: string; name: string; startTime: string; endTime: string; staffIds: string[] }

// One day of an event. A day without an eventId is not on the calendar yet.
export type DayDraft = { key: string; eventId: string | null; date: DayKey; cancelled: boolean; shifts: ShiftDraft[] }

export type EventDraft = {
  baseEventId: string | null
  categoryId: string
  details: string
  city: string
  street: string
  days: DayDraft[]
}

export type EventChoice = { id: string; label: string }

export function blankShift(): ShiftDraft {
  return { key: crypto.randomUUID(), name: "", startTime: "", endTime: "", staffIds: [] }
}

export function blankDraft(today: DayKey): EventDraft {
  return {
    baseEventId: null,
    categoryId: "",
    details: "",
    city: "",
    street: "",
    days: [{ key: "first-day", eventId: null, date: today, cancelled: false, shifts: [{ key: "first-shift", name: "", startTime: "", endTime: "", staffIds: [] }] }],
  }
}

// The day after the last one, with the same shifts and nobody placed in them yet.
export function followingDay(days: DayDraft[]): DayDraft {
  const last = [...days].sort((a, b) => a.date.localeCompare(b.date)).at(-1)
  const date = last && parseDayKey(last.date) ? addDays(last.date, 1) : ""
  const shifts = last?.shifts.map((shift) => ({ ...shift, key: crypto.randomUUID(), staffIds: [] })) ?? [blankShift()]
  return { key: crypto.randomUUID(), eventId: null, date, cancelled: false, shifts }
}

function mapShifts(days: DayDraft[], change: (shift: ShiftDraft) => ShiftDraft): DayDraft[] {
  return days.map((day) => ({ ...day, shifts: day.shifts.map(change) }))
}

export function removeStaff(days: DayDraft[], shiftKey: string, staffId: string): DayDraft[] {
  return mapShifts(days, (shift) => (shift.key === shiftKey ? { ...shift, staffIds: shift.staffIds.filter((id) => id !== staffId) } : shift))
}

// Places a person in a shift. Coming from another shift it is a move; a person is in a shift only once.
export function placeStaff(days: DayDraft[], staffId: string, toShift: string, fromShift: string | null): DayDraft[] {
  if (toShift === fromShift) return days
  const left = fromShift ? removeStaff(days, fromShift, staffId) : days
  return mapShifts(left, (shift) =>
    shift.key === toShift && !shift.staffIds.includes(staffId) ? { ...shift, staffIds: [...shift.staffIds, staffId] } : shift,
  )
}

export function shiftCounts(days: DayDraft[]): Map<string, number> {
  const counts = new Map<string, number>()
  for (const id of days.flatMap((day) => day.shifts.flatMap((shift) => shift.staffIds))) counts.set(id, (counts.get(id) ?? 0) + 1)
  return counts
}
