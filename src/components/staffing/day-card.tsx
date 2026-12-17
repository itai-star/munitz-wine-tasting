"use client"

import { formatDayLong, parseDayKey } from "@/lib/calendar-events"
import { MAX_SHIFTS_PER_DAY, blankShift } from "@/lib/staffing"
import type { DayDraft, ShiftDraft } from "@/lib/staffing"
import { ShiftCard } from "./shift-card"
import type { ShiftCardActions } from "./shift-card"

const inputClass = "min-h-10 rounded-lg border border-stone-300 bg-white px-3 text-base outline-none focus:border-wine focus:ring-2 focus:ring-wine/20"

type DayCardProps = {
  day: DayDraft
  canRemove: boolean
  onChange: (day: DayDraft) => void
  onRemove: () => void
  shiftActions: ShiftCardActions
}

export function DayCard({ day, canRemove, onChange, onRemove, shiftActions }: DayCardProps) {
  function setShift(changed: ShiftDraft): void {
    onChange({ ...day, shifts: day.shifts.map((shift) => (shift.key === changed.key ? changed : shift)) })
  }

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <input type="date" aria-label="תאריך" className={inputClass} value={day.date} onChange={(event) => onChange({ ...day, date: event.target.value })} />
          {parseDayKey(day.date) && <span className="text-sm font-bold text-stone-700">{formatDayLong(day.date)}</span>}
          {day.cancelled && <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-bold text-red-800">מבוטל בלוח</span>}
        </div>
        {canRemove && (
          <button type="button" onClick={onRemove} className="min-h-10 text-sm font-bold text-red-700 hover:underline">
            הסרת התאריך
          </button>
        )}
      </div>

      {day.shifts.map((shift, index) => (
        <ShiftCard
          key={shift.key}
          shift={shift}
          title={`משמרת ${index + 1}`}
          onChange={setShift}
          onRemove={() => onChange({ ...day, shifts: day.shifts.filter((other) => other.key !== shift.key) })}
          actions={shiftActions}
        />
      ))}

      {day.shifts.length < MAX_SHIFTS_PER_DAY && (
        <button
          type="button"
          onClick={() => onChange({ ...day, shifts: [...day.shifts, blankShift()] })}
          className="min-h-10 rounded-lg border border-dashed border-stone-400 px-4 text-sm font-bold text-stone-700 hover:border-wine hover:text-wine"
        >
          הוספת משמרת
        </button>
      )}
    </section>
  )
}
