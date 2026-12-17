"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { importEmployees, importMonthHours, importYearHours } from "@/server/actions/work-hours-import-actions"
import type { ImportSummary } from "@/server/actions/work-hours-import-actions"
import { FIELD_CLASS } from "./format"

type Target = { kind: "employees" } | { kind: "month"; year: number; month: number } | { kind: "year"; year: number; years: number[] }

type Props = { title: string; description: string; target: Target }

function send(target: Target, historyYear: number, formData: FormData) {
  if (target.kind === "employees") return importEmployees(formData)
  if (target.kind === "month") return importMonthHours(target.year, target.month, formData)
  return importYearHours(historyYear, formData)
}

export function ExcelImport({ title, description, target }: Props) {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [historyYear, setHistoryYear] = useState(target.kind === "year" ? target.year : 0)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [summary, setSummary] = useState<ImportSummary | null>(null)

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    setSubmitting(true)
    setError("")
    setSummary(null)
    const formData = new FormData()
    formData.set("file", file)
    const result = await send(target, historyYear, formData)
    setSubmitting(false)
    if (fileInputRef.current) fileInputRef.current.value = ""
    if (result.success) {
      setSummary(result.data)
      router.refresh()
    } else {
      setError(result.error.message)
    }
  }

  return (
    <section className="bg-white rounded-xl shadow-sm border border-stone-200 p-4 space-y-3">
      <h2 className="text-lg font-bold text-stone-800">{title}</h2>
      <p className="text-sm text-stone-600">{description}</p>
      <div className="flex flex-wrap items-center gap-3">
        {target.kind === "year" && (
          <label className="inline-flex items-center gap-2 font-bold text-stone-800">
            לשנה
            <select value={historyYear} onChange={(event) => setHistoryYear(Number(event.target.value))} className={FIELD_CLASS}>
              {target.years.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        )}
        <a
          href={`/api/work-hours/template?kind=${target.kind}`}
          download
          className="border border-stone-300 text-stone-800 font-semibold px-5 py-2.5 rounded-lg hover:bg-stone-50 transition-colors"
        >
          קובץ לדוגמה
        </a>
        <label className="bg-wine text-white font-semibold px-5 py-2.5 rounded-lg cursor-pointer hover:bg-wine-dark transition-colors">
          {submitting ? "מייבא..." : "ייבוא מאקסל"}
          <input ref={fileInputRef} type="file" accept=".xlsx" onChange={handleFileChange} disabled={submitting} className="hidden" />
        </label>
      </div>

      {error && (
        <p role="alert" className="text-red-600 text-sm bg-red-50 px-3 py-2 rounded">
          {error}
        </p>
      )}
      {summary && (
        <div className="text-sm space-y-2">
          <p className="text-emerald-700 font-semibold">
            נוספו {summary.created} ועודכנו {summary.updated} רשומות.
          </p>
          {summary.errors.length > 0 && (
            <div className="text-red-600">
              <p>{summary.errors.length} שורות לא נקלטו:</p>
              <ul className="list-disc ps-5 mt-1">
                {summary.errors.map((rowError, index) => (
                  <li key={index}>
                    {rowError.sheet}, שורה {rowError.row}: {rowError.message}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
