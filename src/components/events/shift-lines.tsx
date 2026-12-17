import { formatTimeRange } from "@/lib/calendar-events"
import type { EventShiftRow } from "@/lib/calendar-events"

// The shifts of an event day, each with its hours and the people placed in it.
export function ShiftLines({ shifts }: { shifts: EventShiftRow[] }) {
  if (shifts.length === 0) return null
  return (
    <span className="block space-y-0.5 pt-0.5">
      {shifts.map((shift, index) => (
        <span key={shift.id} className="block text-xs font-semibold text-stone-700">
          <span className="font-extrabold">
            {shift.name ?? `משמרת ${index + 1}`} <bdi className="whitespace-nowrap">{formatTimeRange(shift)}</bdi>:
          </span>{" "}
          {shift.staff.length > 0 ? shift.staff.join(", ") : "אין שיבוץ"}
        </span>
      ))}
    </span>
  )
}
