import { formatShekels, hebrewMonthName } from "@/lib/credit"
import type { Dashboard, EmployeeFigures } from "@/lib/work-hours"
import { MonthlyBarChart } from "./monthly-bar-chart"
import { formatHours } from "./format"

type Props = { dashboard: Dashboard; year: number; month: number | null }

function Change({ now, before, year }: { now: number; before: number; year: number }) {
  if (before === 0) return <p className="text-xs text-stone-400 mt-1">אין נתונים להשוואה מ-{year - 1}</p>
  const percent = ((now - before) / before) * 100
  const direction = percent > 0 ? "▲" : percent < 0 ? "▼" : "■"
  return (
    <p className="text-xs text-stone-600 mt-1">
      {direction} <bdi>{Math.abs(percent).toFixed(1)}%</bdi> לעומת אותם חודשים ב-{year - 1}
    </p>
  )
}

function Tile({ label, value, children }: { label: string; value: string; children?: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-stone-200 p-4">
      <p className="text-sm font-semibold text-stone-600">{label}</p>
      <p className="mt-1 text-xl sm:text-2xl font-extrabold text-stone-900 break-words">
        <bdi>{value}</bdi>
      </p>
      {children}
    </div>
  )
}

function EmployeeBars({ rows }: { rows: EmployeeFigures[] }) {
  const max = Math.max(1, ...rows.map((row) => row.costAgorot))
  return (
    <section className="bg-white rounded-xl shadow-sm border border-stone-200 p-4">
      <h3 className="text-base font-bold text-stone-800 mb-3">עלות לפי עובד</h3>
      <ul className="space-y-3">
        {rows.map((row) => (
          <li key={row.employeeId}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="font-bold text-stone-900">{row.name}</span>
              <span className="text-sm text-stone-600">
                <bdi>{formatHours(row.hours)}</bdi> שעות · <bdi className="font-extrabold text-stone-900">{formatShekels(row.costAgorot)}</bdi>
              </span>
            </div>
            <div className="mt-1 h-3 rounded-full bg-stone-100 overflow-hidden" aria-hidden="true">
              <div className="h-full rounded-full bg-wine" style={{ width: `${(row.costAgorot / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function WorkHoursDashboard({ dashboard, year, month }: Props) {
  const { totals, previous, byMonth, byEmployee } = dashboard
  const costRows = byMonth.map((row) => ({
    month: row.month,
    label: hebrewMonthName(row.month),
    current: row.costAgorot / 100,
    previous: row.previousCostAgorot / 100,
  }))
  const hourRows = byMonth.map((row) => ({ month: row.month, label: hebrewMonthName(row.month), current: row.hours, previous: row.previousHours }))

  return (
    <div className="space-y-4">
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <Tile label="עלות עובדים" value={formatShekels(totals.costAgorot)}>
          <Change now={totals.costAgorot} before={previous.costAgorot} year={year} />
        </Tile>
        <Tile label="שעות עבודה" value={formatHours(totals.hours)}>
          <Change now={totals.hours} before={previous.hours} year={year} />
        </Tile>
        <Tile label="עלות ממוצעת לשעה" value={totals.perHourAgorot === null ? "—" : formatShekels(totals.perHourAgorot)} />
        <Tile label="עובדים שדיווחו" value={String(totals.employees)} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <MonthlyBarChart title="עלות לפי חודש (₪)" rows={costRows} year={year} selectedMonth={month} unit="money" />
        <MonthlyBarChart title="שעות לפי חודש" rows={hourRows} year={year} selectedMonth={month} unit="hours" />
      </div>

      {byEmployee.length > 0 && <EmployeeBars rows={byEmployee} />}

      <details className="bg-white rounded-xl shadow-sm border border-stone-200 p-4">
        <summary className="cursor-pointer text-base font-bold text-wine">טבלה לפי חודש</summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-stone-200 text-stone-600">
                <th className="py-2 text-start">חודש</th>
                <th className="py-2 text-center">שעות</th>
                <th className="py-2 text-center">עלות</th>
                <th className="py-2 text-center">עלות {year - 1}</th>
              </tr>
            </thead>
            <tbody>
              {byMonth.map((row) => (
                <tr key={row.month} className={`border-b border-stone-100 ${row.month === month ? "bg-stone-50 font-bold" : ""}`}>
                  <td className="py-2">{hebrewMonthName(row.month)}</td>
                  <td className="py-2 text-center">{formatHours(row.hours)}</td>
                  <td className="py-2 text-center">{formatShekels(row.costAgorot)}</td>
                  <td className="py-2 text-center text-stone-500">{formatShekels(row.previousCostAgorot)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  )
}
