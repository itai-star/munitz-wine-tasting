"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { calendarHref, monthOf, parseDayKey, yearOf } from "@/lib/calendar-events"
import type { CategoryRow } from "@/lib/calendar-events"
import { MAX_EVENT_DAYS, followingDay, placeStaff, removeStaff, shiftCounts } from "@/lib/staffing"
import type { DayDraft, EventChoice, EventDraft, StaffMember } from "@/lib/staffing"
import { saveStaffedEvent } from "@/server/actions/staffing-actions"
import { DayCard } from "./day-card"
import { EventFields } from "./event-fields"
import { StaffPanel } from "./staff-panel"
import { STAFF_LIST_TARGET, useStaffDrag } from "./use-staff-drag"
import type { DragSource } from "./use-staff-drag"

type StaffingBoardProps = {
  initial: EventDraft
  staff: StaffMember[]
  categories: CategoryRow[]
  choices: EventChoice[]
  justSaved: boolean
}

const UNSAVED_QUESTION = "יש שינויים שלא נשמרו. לעבור בכל זאת?"

function savedEventHref(draft: EventDraft): string {
  const date = draft.days[0]?.date
  return date && parseDayKey(date) ? calendarHref({ year: yearOf(date), view: "month", month: monthOf(date) }) : "/admin/events"
}

export function StaffingBoard({ initial, staff, categories, choices, justSaved }: StaffingBoardProps) {
  const router = useRouter()
  const [draft, setDraft] = useState(initial)
  const [removedEventIds, setRemovedEventIds] = useState<string[]>([])
  const [isDirty, setIsDirty] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!isDirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [isDirty])

  const update = useCallback((change: (current: EventDraft) => EventDraft) => {
    setDraft(change)
    setIsDirty(true)
  }, [])

  const drop = useCallback(
    ({ staffId, fromShift }: DragSource, target: string | null) => {
      if (target === null) return
      if (target !== STAFF_LIST_TARGET) update((current) => ({ ...current, days: placeStaff(current.days, staffId, target, fromShift) }))
      else if (fromShift) update((current) => ({ ...current, days: removeStaff(current.days, fromShift, staffId) }))
    },
    [update],
  )
  const { drag, start, wasDragged } = useStaffDrag(drop)

  const staffById = new Map(staff.map((member) => [member.id, member]))
  const selected = selectedId ? (staffById.get(selectedId) ?? null) : null
  const current = choices.find((choice) => draft.days.some((day) => day.eventId === choice.id))?.id ?? draft.baseEventId ?? ""

  function open(eventId: string): void {
    if (isDirty && !confirm(UNSAVED_QUESTION)) return
    const params = new URLSearchParams({ rev: String(Date.now()) })
    if (eventId) params.set("event", eventId)
    router.push(`/admin/staffing?${params.toString()}`)
  }

  function setDay(changed: DayDraft): void {
    update((value) => ({ ...value, days: value.days.map((day) => (day.key === changed.key ? changed : day)) }))
  }

  function removeDay(removed: DayDraft): void {
    const question = removed.eventId ? "להסיר את התאריך? בשמירה הוא יימחק גם מלוח האירועים." : "להסיר את התאריך ואת המשמרות שבו?"
    if (!confirm(question)) return
    if (removed.eventId) setRemovedEventIds((ids) => [...ids, removed.eventId as string])
    update((value) => ({ ...value, days: value.days.filter((day) => day.key !== removed.key) }))
  }

  async function save(event: React.FormEvent): Promise<void> {
    event.preventDefault()
    setBusy(true)
    setError("")
    const { baseEventId, categoryId, details, city, street } = draft
    const days = draft.days.map((day) => ({
      eventId: day.eventId,
      date: day.date,
      shifts: day.shifts.map(({ name, startTime, endTime, staffIds }) => ({ name, startTime, endTime, staffIds })),
    }))
    const result = await saveStaffedEvent({ baseEventId, categoryId, details, city, street, days, removedEventIds })
    if (!result.success) {
      setBusy(false)
      setError(result.error.message)
      return
    }
    setIsDirty(false)
    router.push(`/admin/staffing?event=${result.data.eventId}&saved=1&rev=${Date.now()}`)
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_16rem]">
      <form onSubmit={save} className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="בחירת אירוע לשיבוץ"
            value={current}
            onChange={(event) => open(event.target.value)}
            className="min-h-11 min-w-0 flex-1 rounded-lg border border-stone-300 bg-white px-3 text-base font-bold outline-none focus:border-wine"
          >
            <option value="">אירוע חדש</option>
            {current && !choices.some((choice) => choice.id === current) && <option value={current}>{initial.details}</option>}
            {choices.map((choice) => (
              <option key={choice.id} value={choice.id}>
                {choice.label}
              </option>
            ))}
          </select>
          {draft.baseEventId && (
            <button type="button" onClick={() => open("")} className="min-h-11 rounded-lg border border-wine px-4 text-sm font-bold text-wine hover:bg-wine/5">
              אירוע חדש
            </button>
          )}
        </div>

        <EventFields draft={draft} categories={categories} onChange={(changed) => update(() => changed)} />

        {draft.days.map((day) => (
          <DayCard
            key={day.key}
            day={day}
            canRemove={draft.days.length > 1}
            onChange={setDay}
            onRemove={() => removeDay(day)}
            shiftActions={{
              staffById,
              selected,
              overShift: drag?.over ?? null,
              onPlaceSelected: (shiftKey) => selected && drop({ staffId: selected.id, fromShift: null }, shiftKey),
              onRemoveStaff: (shiftKey, staffId) => update((value) => ({ ...value, days: removeStaff(value.days, shiftKey, staffId) })),
              onDragStart: (event, shiftKey, staffId) => start(event, { staffId, fromShift: shiftKey }),
            }}
          />
        ))}

        {draft.days.length < MAX_EVENT_DAYS && (
          <button
            type="button"
            onClick={() => update((value) => ({ ...value, days: [...value.days, followingDay(value.days)] }))}
            className="min-h-11 w-full rounded-2xl border border-dashed border-stone-400 text-sm font-bold text-stone-700 hover:border-wine hover:text-wine"
          >
            הוספת תאריך
          </button>
        )}

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-bold text-red-700">
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={busy} className="min-h-11 rounded-lg bg-wine px-8 text-base font-bold text-white hover:bg-wine-dark disabled:opacity-50">
            {busy ? "שומר..." : "שמירה ללוח האירועים"}
          </button>
          {isDirty && <span className="text-sm font-semibold text-stone-600">יש שינויים שלא נשמרו</span>}
          {justSaved && !isDirty && (
            <p role="status" className="text-sm font-bold text-green-800">
              נשמר.{" "}
              <Link href={savedEventHref(initial)} className="underline">
                לצפייה בלוח האירועים
              </Link>
            </p>
          )}
        </div>
      </form>

      <StaffPanel
        staff={staff.filter((member) => member.isActive)}
        counts={shiftCounts(draft.days)}
        selectedId={selectedId}
        isDropTarget={drag?.fromShift != null && drag.over === STAFF_LIST_TARGET}
        onSelect={(id) => !wasDragged() && setSelectedId((value) => (value === id ? null : id))}
        onDragStart={(event, staffId) => start(event, { staffId, fromShift: null })}
      />

      {drag && (
        <div
          aria-hidden
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-[130%] whitespace-nowrap rounded-full bg-wine px-4 py-2 text-sm font-bold text-white shadow-lg"
          style={{ left: drag.x, top: drag.y }}
        >
          {staffById.get(drag.staffId)?.name}
        </div>
      )}
    </div>
  )
}
