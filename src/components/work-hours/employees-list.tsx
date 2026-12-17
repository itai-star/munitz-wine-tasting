"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { formatShekels } from "@/lib/credit"
import type { EmployeeRow } from "@/lib/work-hours"
import { deleteEmployee, setEmployeeActive } from "@/server/actions/work-hours-actions"
import { EmployeeForm } from "./employee-form"

export type ListedEmployee = EmployeeRow & { hasHistory: boolean }

function EmployeeItem({ employee }: { employee: ListedEmployee }) {
  const router = useRouter()
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState("")

  async function run(action: () => ReturnType<typeof deleteEmployee>) {
    setError("")
    const result = await action()
    if (result.success) router.refresh()
    else setError(result.error.message)
  }

  if (editing) {
    return (
      <li className="py-3">
        <EmployeeForm employee={employee} onDone={() => setEditing(false)} />
      </li>
    )
  }

  return (
    <li className={`flex flex-wrap items-center justify-between gap-2 py-3 ${employee.isActive ? "" : "opacity-60"}`}>
      <div>
        <p className="font-bold text-stone-900">
          {employee.fullName}
          {!employee.isActive && <span className="ms-2 text-xs font-semibold text-stone-500">לא פעיל</span>}
        </p>
        {employee.hourlyCostAgorot > 0 ? (
          <p className="text-sm text-stone-600">
            <bdi>{formatShekels(employee.hourlyCostAgorot)}</bdi> לשעה
          </p>
        ) : (
          <p className="text-sm font-bold text-red-700">חסרה עלות לשעה</p>
        )}
      </div>
      <div className="flex gap-4 text-sm font-semibold">
        <button type="button" onClick={() => setEditing(true)} className="text-wine hover:underline">
          עריכה
        </button>
        <button
          type="button"
          onClick={() => void run(() => setEmployeeActive(employee.id, !employee.isActive))}
          className="text-stone-600 hover:underline"
        >
          {employee.isActive ? "העברה ללא פעיל" : "החזרה לפעיל"}
        </button>
        {!employee.hasHistory && (
          <button
            type="button"
            onClick={() => confirm(`למחוק את ${employee.fullName}?`) && void run(() => deleteEmployee(employee.id))}
            className="text-red-700 hover:underline"
          >
            מחיקה
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="w-full text-red-600 text-sm">
          {error}
        </p>
      )}
    </li>
  )
}

export function EmployeesList({ employees }: { employees: ListedEmployee[] }) {
  return (
    <section className="bg-white rounded-xl shadow-sm border border-stone-200 p-4 space-y-4">
      <h2 className="text-lg font-bold text-stone-800">עובדים</h2>
      <EmployeeForm />
      {employees.length === 0 ? (
        <p className="text-stone-500">עדיין אין עובדים. אפשר להוסיף כאן אחד אחד, או לייבא קובץ.</p>
      ) : (
        <ul className="divide-y divide-stone-100 border-t border-stone-100">
          {employees.map((employee) => (
            <EmployeeItem key={employee.id} employee={employee} />
          ))}
        </ul>
      )}
    </section>
  )
}
