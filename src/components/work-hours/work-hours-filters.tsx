"use client"

import { useRouter } from "next/navigation"
import { hebrewMonthName } from "@/lib/credit"
import { MONTHS } from "@/lib/work-hours"
import { FIELD_CLASS } from "./format"

type Props = {
  view: "dashboard" | "hours"
  year: number
  years: number[]
  month: number | null
  employeeId?: string | null
  employees?: { id: string; fullName: string }[]
}

export function WorkHoursFilters({ view, year, years, month, employeeId = null, employees }: Props) {
  const router = useRouter()

  function show(next: { year?: number; month?: string; employee?: string }) {
    const params = new URLSearchParams({
      view,
      year: String(next.year ?? year),
      month: next.month ?? (month === null ? "all" : String(month)),
    })
    const employee = next.employee ?? employeeId
    if (employee) params.set("employee", employee)
    router.push(`/admin/work-hours?${params}`)
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <label className="inline-flex items-center gap-2 text-base font-bold text-stone-800">
        שנה
        <select value={year} onChange={(event) => show({ year: Number(event.target.value) })} className={FIELD_CLASS}>
          {years.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>
      <label className="inline-flex items-center gap-2 text-base font-bold text-stone-800">
        חודש
        <select value={month ?? "all"} onChange={(event) => show({ month: event.target.value })} className={FIELD_CLASS}>
          {view === "dashboard" && <option value="all">כל השנה</option>}
          {MONTHS.map((option) => (
            <option key={option} value={option}>
              {hebrewMonthName(option)}
            </option>
          ))}
        </select>
      </label>
      {employees && (
        <label className="inline-flex items-center gap-2 text-base font-bold text-stone-800">
          עובד
          <select value={employeeId ?? ""} onChange={(event) => show({ employee: event.target.value })} className={FIELD_CLASS}>
            <option value="">כל העובדים</option>
            {employees.map((employee) => (
              <option key={employee.id} value={employee.id}>
                {employee.fullName}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  )
}
