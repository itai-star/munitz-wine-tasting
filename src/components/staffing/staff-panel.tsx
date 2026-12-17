"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import type { StaffMember } from "@/lib/staffing"
import { addStaffMember, removeStaffMember } from "@/server/actions/staffing-actions"
import type { Result } from "@/types"
import { STAFF_LIST_TARGET } from "./use-staff-drag"

type StaffPanelProps = {
  staff: StaffMember[]
  counts: Map<string, number>
  selectedId: string | null
  isDropTarget: boolean
  onSelect: (staffId: string) => void
  onDragStart: (event: React.PointerEvent, staffId: string) => void
}

export function StaffPanel({ staff, counts, selectedId, isDropTarget, onSelect, onDragStart }: StaffPanelProps) {
  const router = useRouter()
  const [name, setName] = useState("")
  const [managing, setManaging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  async function run(action: () => Promise<Result<null>>): Promise<boolean> {
    setBusy(true)
    setError("")
    const result = await action()
    setBusy(false)
    if (result.success) router.refresh()
    else setError(result.error.message)
    return result.success
  }

  async function add(event: React.FormEvent): Promise<void> {
    event.preventDefault()
    if (await run(() => addStaffMember(name))) setName("")
  }

  function remove(member: StaffMember): void {
    if (confirm(`להסיר את ${member.name} מרשימת הצוות? ההסרה תקפה גם במסך שעות העבודה.`)) void run(() => removeStaffMember(member.id))
  }

  return (
    <aside
      data-drop={STAFF_LIST_TARGET}
      aria-label="אנשי צוות"
      className={`order-first lg:order-none sticky top-0 lg:top-4 z-20 self-start rounded-2xl border bg-white p-3 shadow-sm space-y-3 ${
        isDropTarget ? "border-wine ring-2 ring-wine/30" : "border-stone-200"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold text-stone-900">אנשי צוות</h2>
        <button type="button" onClick={() => setManaging((value) => !value)} className="min-h-9 text-sm font-bold text-wine hover:underline">
          {managing ? "סיום" : "ניהול הרשימה"}
        </button>
      </div>

      {managing && (
        <form onSubmit={add} className="flex gap-2">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="שם מלא"
            aria-label="שם מלא של איש צוות חדש"
            maxLength={80}
            required
            className="min-w-0 flex-1 min-h-10 rounded-lg border border-stone-300 px-3 text-base outline-none focus:border-wine focus:ring-2 focus:ring-wine/20"
          />
          <button type="submit" disabled={busy} className="min-h-10 rounded-lg bg-wine px-4 text-sm font-bold text-white hover:bg-wine-dark disabled:opacity-50">
            הוספה
          </button>
        </form>
      )}

      {error && (
        <p role="alert" className="text-sm font-bold text-red-700">
          {error}
        </p>
      )}

      {staff.length === 0 ? (
        <p className="text-sm text-stone-500">עדיין אין אנשי צוות. לוחצים על &quot;ניהול הרשימה&quot; ומוסיפים.</p>
      ) : (
        <ul className="flex flex-wrap lg:flex-col gap-2 max-h-32 lg:max-h-[65vh] overflow-y-auto p-0.5">
          {staff.map((member) => (
            <li key={member.id} className="flex items-center gap-1">
              <button
                type="button"
                aria-pressed={selectedId === member.id}
                onPointerDown={(event) => onDragStart(event, member.id)}
                onClick={() => onSelect(member.id)}
                className={`flex min-h-9 lg:min-h-10 lg:w-full flex-1 touch-none select-none cursor-grab items-center justify-between gap-2 rounded-full border px-3 lg:px-4 text-sm font-bold ${
                  selectedId === member.id ? "border-wine bg-wine text-white" : "border-stone-300 bg-stone-50 text-stone-800 hover:border-wine"
                }`}
              >
                <span>{member.name}</span>
                {counts.has(member.id) && (
                  <span
                    title="מספר המשמרות באירוע הזה"
                    className={`rounded-full px-2 text-xs ${selectedId === member.id ? "bg-white/25" : "bg-stone-200 text-stone-700"}`}
                  >
                    {counts.get(member.id)}
                  </span>
                )}
              </button>
              {managing && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => remove(member)}
                  aria-label={`הסרת ${member.name} מהרשימה`}
                  className="h-10 w-10 shrink-0 rounded-full text-xl leading-none text-red-700 hover:bg-red-50 disabled:opacity-50"
                >
                  ×
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {staff.length > 0 && <p className="hidden lg:block text-xs text-stone-500">גוררים שם אל משמרת, או לוחצים על שם ואז על המשמרת.</p>}
    </aside>
  )
}
