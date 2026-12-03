"use client"

import { useRouter } from "next/navigation"

export function SeasonSelect({ year, years }: { year: number; years: number[] }) {
  const router = useRouter()
  return (
    <label className="inline-flex items-center gap-2 text-sm font-extrabold text-stone-700">
      חורף
      <select
        value={year}
        onChange={(event) => router.push(`/admin/chill-portions?season=${event.target.value}`)}
        className="min-h-11 rounded-lg border border-stone-300 bg-white px-3 text-base font-bold text-stone-900 focus:border-wine focus:ring-2 focus:ring-wine/20 outline-none"
      >
        {years.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  )
}
