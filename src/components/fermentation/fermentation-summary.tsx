import { CollapsibleSection } from "@/components/layout/collapsible-section"
import { averageDays, formatAverageDays, formatDayNumeric } from "@/lib/fermentation-summary"
import type { FermentationRow } from "@/lib/fermentation-summary"

export function FermentationTable({ rows }: { rows: FermentationRow[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-stone-200">
      <table className="w-full text-sm">
        <thead className="bg-stone-50 text-stone-600">
          <tr>
            <th scope="col" className="px-2 py-2 text-start font-bold">מכל</th>
            <th scope="col" className="px-2 py-2 text-start font-bold">כרם</th>
            <th scope="col" className="px-2 py-2 text-start font-bold">תאריך התחלה</th>
            <th scope="col" className="px-2 py-2 text-start font-bold">תאריך סיום</th>
            <th scope="col" className="px-2 py-2 text-start font-bold">משך בימים</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          {rows.map((row) => (
            <tr key={row.id}>
              <th scope="row" className="px-2 py-2 text-start font-bold text-stone-900">
                <bdi>{row.tankName}</bdi>
              </th>
              <td className="px-2 py-2 text-stone-800">
                <bdi>{row.vineyards || "—"}</bdi>
              </td>
              <td className="px-2 py-2 text-stone-800 whitespace-nowrap">
                <bdi>{formatDayNumeric(row.startDay)}</bdi>
              </td>
              <td className="px-2 py-2 text-stone-800 whitespace-nowrap">
                {row.endDay ? <bdi>{formatDayNumeric(row.endDay)}</bdi> : <span className="font-bold text-amber-800">עדיין בתסיסה</span>}
              </td>
              <td className="px-2 py-2 font-extrabold text-stone-900 whitespace-nowrap">
                <bdi>{row.days}</bdi>
                {row.isRunning && <span className="ms-1 text-xs font-bold text-amber-800">עד היום</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function AverageNote({ rows }: { rows: FermentationRow[] }) {
  const average = averageDays(rows)
  if (average === null) return null
  const finished = rows.filter((row) => !row.isRunning).length
  return (
    <p className="mt-2 text-sm font-bold text-stone-700">
      משך ממוצע של תסיסה שהסתיימה: <bdi>{formatAverageDays(average)}</bdi> ימים, מתוך <bdi>{finished}</bdi> תסיסות שהסתיימו.
    </p>
  )
}

export function FermentationSummary({ rows }: { rows: FermentationRow[] }) {
  return (
    <CollapsibleSection title="סיכום תסיסות לפי סדר הקליטה">
      <p className="mb-3 text-sm text-stone-600">
        משך התסיסה הוא מספר הימים מתאריך ההתחלה ועד היום שנלחץ הכפתור &quot;סמן כתסיסה שהסתיימה&quot;. תסיסה שעדיין פעילה נספרת עד היום.
      </p>
      <FermentationTable rows={rows} />
      <AverageNote rows={rows} />
    </CollapsibleSection>
  )
}
