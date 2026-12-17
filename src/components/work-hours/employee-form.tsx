"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { saveEmployee } from "@/server/actions/work-hours-actions"
import type { EmployeeRow } from "@/lib/work-hours"
import { FIELD_CLASS } from "./format"

// Without an employee the form adds a new one.
export function EmployeeForm({ employee, onDone }: { employee?: EmployeeRow; onDone?: () => void }) {
  const router = useRouter()
  const [fullName, setFullName] = useState(employee?.fullName ?? "")
  const [cost, setCost] = useState(employee?.hourlyCostAgorot ? String(employee.hourlyCostAgorot / 100) : "")
  const [applyToPast, setApplyToPast] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    setError("")
    const result = await saveEmployee({ id: employee?.id ?? null, fullName, costShekels: Number(cost), applyToPast })
    setSubmitting(false)
    if (!result.success) {
      setError(result.error.message)
      return
    }
    if (!employee) {
      setFullName("")
      setCost("")
    }
    onDone?.()
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm font-semibold text-stone-700">
          שם מלא
          <input value={fullName} onChange={(event) => setFullName(event.target.value)} required className={FIELD_CLASS} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold text-stone-700">
          עלות לשעה (₪)
          <input
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            value={cost}
            onChange={(event) => setCost(event.target.value)}
            required
            className={`${FIELD_CLASS} w-32`}
          />
        </label>
        <button
          type="submit"
          disabled={submitting}
          className="bg-wine text-white font-semibold px-5 py-2.5 rounded-lg hover:bg-wine-dark transition-colors disabled:opacity-60"
        >
          {submitting ? "שומר..." : employee ? "שמירה" : "הוספת עובד"}
        </button>
        {employee && (
          <button type="button" onClick={onDone} className="text-stone-600 px-3 py-2.5 hover:underline">
            ביטול
          </button>
        )}
      </div>
      {employee && (
        <label className="flex items-center gap-2 text-sm text-stone-600">
          <input type="checkbox" checked={applyToPast} onChange={(event) => setApplyToPast(event.target.checked)} />
          להחיל את העלות גם על חודשים שכבר דווחו
        </label>
      )}
      {error && (
        <p role="alert" className="text-red-600 text-sm">
          {error}
        </p>
      )}
    </form>
  )
}
