"use client"

import { MAX_SHIFT_NAME } from "@/lib/staffing"
import type { ShiftDraft, StaffMember } from "@/lib/staffing"

const inputClass = "min-h-10 rounded-lg border border-stone-300 bg-white px-2 text-base outline-none focus:border-wine focus:ring-2 focus:ring-wine/20"

export type ShiftCardActions = {
  staffById: Map<string, StaffMember>
  selected: StaffMember | null
  overShift: string | null
  onPlaceSelected: (shiftKey: string) => void
  onRemoveStaff: (shiftKey: string, staffId: string) => void
  onDragStart: (event: React.PointerEvent, shiftKey: string, staffId: string) => void
}

type ShiftCardProps = {
  shift: ShiftDraft
  title: string
  onChange: (shift: ShiftDraft) => void
  onRemove: () => void
  actions: ShiftCardActions
}

export function ShiftCard({ shift, title, onChange, onRemove, actions }: ShiftCardProps) {
  const { staffById, selected, overShift, onPlaceSelected, onRemoveStaff, onDragStart } = actions
  const isOver = overShift === shift.key

  function remove(): void {
    if (shift.staffIds.length === 0 || confirm(`להסיר את ${title} עם השיבוצים שבה?`)) onRemove()
  }

  return (
    <div data-drop={shift.key} className={`rounded-xl border p-3 space-y-2 transition-colors ${isOver ? "border-wine bg-wine/5 ring-2 ring-wine/30" : "border-stone-200 bg-stone-50"}`}>
      <div className="flex items-center gap-2">
        <input
          aria-label={`שם ${title}`}
          placeholder={title}
          value={shift.name}
          maxLength={MAX_SHIFT_NAME}
          onChange={(event) => onChange({ ...shift, name: event.target.value })}
          className={`${inputClass} min-w-0 flex-1 font-bold`}
        />
        <button type="button" onClick={remove} aria-label={`הסרת ${title}`} className="h-10 w-10 shrink-0 rounded-full text-xl leading-none text-stone-500 hover:bg-stone-200">
          ×
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="flex items-center gap-1 text-sm font-semibold text-stone-600">
          משעה
          <input type="time" className={inputClass} value={shift.startTime} onChange={(event) => onChange({ ...shift, startTime: event.target.value })} />
        </label>
        <label className="flex items-center gap-1 text-sm font-semibold text-stone-600">
          עד
          <input type="time" className={inputClass} value={shift.endTime} onChange={(event) => onChange({ ...shift, endTime: event.target.value })} />
        </label>
      </div>

      <ul className="flex min-h-12 flex-wrap items-center gap-2 rounded-lg border border-dashed border-stone-300 bg-white p-2">
        {shift.staffIds.map((id) => (
          <li key={id} className="flex items-center rounded-full border border-wine/40 bg-wine/10">
            <button
              type="button"
              onPointerDown={(event) => onDragStart(event, shift.key, id)}
              className="min-h-9 touch-none select-none cursor-grab ps-3 pe-1 text-sm font-bold text-stone-900"
            >
              {staffById.get(id)?.name ?? "?"}
            </button>
            <button
              type="button"
              onClick={() => onRemoveStaff(shift.key, id)}
              aria-label={`הסרת ${staffById.get(id)?.name ?? ""} מהמשמרת`}
              className="h-9 w-9 rounded-full text-lg leading-none text-stone-600 hover:bg-wine/20"
            >
              ×
            </button>
          </li>
        ))}
        {selected && !shift.staffIds.includes(selected.id) ? (
          <li>
            <button type="button" onClick={() => onPlaceSelected(shift.key)} className="min-h-9 rounded-full bg-wine px-4 text-sm font-bold text-white hover:bg-wine-dark">
              שיבוץ {selected.name} כאן
            </button>
          </li>
        ) : (
          shift.staffIds.length === 0 && <li className="text-sm text-stone-500">גוררים לכאן אנשי צוות</li>
        )}
      </ul>
    </div>
  )
}
