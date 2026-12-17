"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { formatShekels, hebrewMonthName } from "@/lib/credit"
import { entryCostAgorot } from "@/lib/work-hours"
import { saveMonthHours } from "@/server/actions/work-hours-actions"
import { FIELD_CLASS } from "./format"

export type MonthHoursRow = { employeeId: string; fullName: string; hours: number | null; hourlyCostAgorot: number }

export function MonthHoursForm({ year, month, rows }: { year: number; month: number; rows: MonthHoursRow[] }) {
  const router = useRouter()
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(rows.map((row) => [row.employeeId, row.hours === null ? "" : String(row.hours)]))
  )
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  const total = rows.reduce(
    (sum, row) => sum + entryCostAgorot({ hours: Number(values[row.employeeId]) || 0, hourlyCostAgorot: row.hourlyCostAgorot }),
    0
  )

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    setMessage(null)
    const result = await saveMonthHours({
      year,
      month,
      rows: rows.map((row) => {
        const value = (values[row.employeeId] ?? "").trim()
        return { employeeId: row.employeeId, hours: value === "" ? null : Number(value) }
      }),
    })
    setSubmitting(false)
    if (result.success) {
      setMessage({ ok: true, text: `נשמר. דיווחו ${result.data.saved} עובדים` })
      router.refresh()
    } else {
      setMessage({ ok: false, text: result.error.message })
    }
  }

  if (rows.length === 0) {
    return <p className="bg-white rounded-xl border border-stone-200 p-4 text-stone-600">יש להוסיף עובדים בלשונית עובדים לפני דיווח שעות.</p>
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border border-stone-200 p-4 space-y-3">
      <h2 className="text-lg font-bold text-stone-800">
        שעות ב{hebrewMonthName(month)} {year}
      </h2>
      <ul className="divide-y divide-stone-100">
        {rows.map((row) => (
          <li key={row.employeeId} className="flex items-center justify-between gap-3 py-2">
            <label htmlFor={`hours-${row.employeeId}`} className="min-w-0">
              <span className="block font-bold text-stone-900">{row.fullName}</span>
              <span className="block text-xs text-stone-500">
                <bdi>{formatShekels(row.hourlyCostAgorot)}</bdi> לשעה
              </span>
            </label>
            <input
              id={`hours-${row.employeeId}`}
              type="number"
              inputMode="decimal"
              min="0"
              max="744"
              step="0.01"
              placeholder="שעות"
              value={values[row.employeeId] ?? ""}
              onChange={(event) => setValues({ ...values, [row.employeeId]: event.target.value })}
              className={`${FIELD_CLASS} w-28 text-center`}
            />
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-base text-stone-700">
          עלות החודש: <bdi className="font-extrabold text-stone-900">{formatShekels(total)}</bdi>
        </p>
        <button
          type="submit"
          disabled={submitting}
          className="bg-wine text-white font-semibold px-6 py-2.5 rounded-lg hover:bg-wine-dark transition-colors disabled:opacity-60"
        >
          {submitting ? "שומר..." : "שמירה"}
        </button>
      </div>
      {message && (
        <p role="status" className={`text-sm ${message.ok ? "text-emerald-700" : "text-red-600"}`}>
          {message.text}
        </p>
      )}
    </form>
  )
}
