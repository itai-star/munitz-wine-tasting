"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { assignPlannedBarrel, unassignPlannedBarrel } from "@/server/actions/barrel-plan-actions"
import { BARREL_LITERS, neededLitersOf } from "@/lib/barrel-plan"
import type { BarrelRow } from "@/lib/barrel-room"
import type { Result } from "@/types"

export type AssignedBarrel = { id: string; barrel: BarrelRow }

// A planned barrel group: the whole barrels of one variety, or the barrels of one manual mix.
export type AssignmentGroup = {
  key: string
  label: string
  color: string
  slots: number
  target: { variety: string } | { mixedId: string }
  assigned: AssignedBarrel[]
}

const selectClass = "min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-base focus:border-wine focus:ring-2 focus:ring-wine/20 outline-none"

function optionText(barrel: BarrelRow): string {
  return `חבית ${barrel.number} · ${barrel.type} · שנת ${barrel.year} · ${barrel.liters} ליטר`
}

function AssignedChip({ item, busy, onRemove }: { item: AssignedBarrel; busy: boolean; onRemove: () => void }) {
  const { barrel } = item
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-stone-200 bg-stone-50 p-3">
      <span className="text-base font-extrabold text-stone-900">
        חבית <bdi>{barrel.number}</bdi>
      </span>
      <dl className="flex flex-wrap gap-x-4 gap-y-0.5 text-sm">
        <div className="flex gap-1">
          <dt className="font-semibold text-stone-600">סוג:</dt>
          <dd className="font-bold text-stone-900">{barrel.type}</dd>
        </div>
        <div className="flex gap-1">
          <dt className="font-semibold text-stone-600">שנה:</dt>
          <dd className="font-bold text-stone-900">
            <bdi>{barrel.year}</bdi>
          </dd>
        </div>
        <div className="flex gap-1">
          <dt className="font-semibold text-stone-600">גודל:</dt>
          <dd className="font-bold text-stone-900">
            <bdi>{barrel.liters}</bdi> ליטר{barrel.liters !== BARREL_LITERS && <> (נדרשים <bdi>{neededLitersOf(barrel.liters)}</bdi>)</>}
          </dd>
        </div>
        {barrel.removed && <dd className="font-bold text-amber-800">הוצאה מהמלאי</dd>}
      </dl>
      <button type="button" disabled={busy} className="ms-auto min-h-10 px-2 text-sm font-bold text-red-700 hover:underline disabled:opacity-50" onClick={onRemove}>
        הסרה
      </button>
    </li>
  )
}

// Picking a real barrel of the barrel room for each barrel the plan needs, so the plan says which barrel holds which wine.
export function BarrelAssignments({
  vintageId,
  groups,
  options,
}: {
  vintageId: string
  groups: AssignmentGroup[]
  options: BarrelRow[]
}) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")

  async function run(action: () => Promise<Result<unknown>>): Promise<void> {
    setBusy(true)
    setMessage("")
    const result = await action()
    setBusy(false)
    if (result.success) router.refresh()
    else setMessage(result.error.message)
  }

  const taken = new Set(groups.flatMap((group) => group.assigned.map((item) => item.barrel.id)))
  const free = options.filter((barrel) => !taken.has(barrel.id))

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
      <h4 className="text-lg font-extrabold text-stone-900">שיוך חביות מחדר החביות</h4>
      <p className="mt-1 text-sm text-stone-600">
        לכל חבית שהתכנון צריך אפשר לבחור חבית אמיתית, ולראות את מספרה, סוגה ושנתה. חבית משויכת פעם אחת בלבד בכל בציר. {free.length} חביות פנויות לשיוך.
      </p>

      {message && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-bold text-red-700">
          {message}
        </p>
      )}

      {groups.length === 0 ? (
        <p className="mt-3 text-sm font-semibold text-stone-600">עדיין אין חביות בתכנון לשייך אליהן.</p>
      ) : (
        <ul className="mt-4 space-y-4">
          {groups.map((group) => {
            const missing = group.slots - group.assigned.length
            return (
              <li key={group.key} className="rounded-xl border border-stone-200 p-3 sm:p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span className="flex items-center gap-2 text-base font-extrabold text-stone-900">
                    <span className="h-3.5 w-3.5 rounded-sm" style={{ backgroundColor: group.color }} aria-hidden="true" />
                    {group.label}
                  </span>
                  <span className={`text-sm font-extrabold ${missing === 0 ? "text-emerald-800" : "text-stone-700"}`}>
                    <bdi>{group.assigned.length}</bdi> מתוך <bdi>{group.slots}</bdi> חביות משויכות
                  </span>
                </div>

                {group.assigned.length > 0 && (
                  <ul className="mt-3 space-y-2">
                    {group.assigned.map((item) => (
                      <AssignedChip key={item.id} item={item} busy={busy} onRemove={() => void run(() => unassignPlannedBarrel(item.id))} />
                    ))}
                  </ul>
                )}
                {group.assigned.length > group.slots && (
                  <p className="mt-2 text-sm font-bold text-amber-800">יש יותר חביות משויכות ממה שהתכנון צריך עכשיו. אפשר להסיר את העודף.</p>
                )}

                {missing > 0 && (
                  <div className="mt-3">
                    <label htmlFor={`assign-${group.key}`} className="mb-1 block text-sm font-bold text-stone-800">
                      הוספת חבית
                    </label>
                    <select
                      id={`assign-${group.key}`}
                      className={selectClass}
                      value=""
                      disabled={busy || free.length === 0}
                      onChange={(event) => {
                        const barrelId = event.target.value
                        if (barrelId) void run(() => assignPlannedBarrel({ vintageId, barrelId, ...group.target }))
                      }}
                    >
                      <option value="">{free.length === 0 ? "אין חביות פנויות" : "— בחירת חבית —"}</option>
                      {free.map((barrel) => (
                        <option key={barrel.id} value={barrel.id}>
                          {optionText(barrel)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
