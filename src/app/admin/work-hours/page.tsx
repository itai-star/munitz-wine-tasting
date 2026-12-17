import Link from "next/link"
import { EmployeesList } from "@/components/work-hours/employees-list"
import { ExcelImport } from "@/components/work-hours/excel-import"
import { MonthHoursForm } from "@/components/work-hours/month-hours-form"
import { WorkHoursDashboard } from "@/components/work-hours/work-hours-dashboard"
import { WorkHoursFilters } from "@/components/work-hours/work-hours-filters"
import { hebrewMonthName } from "@/lib/credit"
import { MAX_YEAR, MIN_YEAR, MONTHS, buildDashboard } from "@/lib/work-hours"
import { loadWorkHours } from "@/server/work-hours-data"
import type { WorkHoursData } from "@/server/work-hours-data"

export const dynamic = "force-dynamic"

// The first year the winery's history is kept from.
const FIRST_YEAR = 2020

const VIEWS = [
  { key: "dashboard", label: "דשבורד" },
  { key: "hours", label: "דיווח שעות" },
  { key: "employees", label: "עובדים" },
] as const

type SearchParams = { view?: string; year?: string; month?: string; employee?: string }

function yearOptions(data: WorkHoursData, shown: number): number[] {
  const known = [...data.entries.map((entry) => entry.year), FIRST_YEAR, new Date().getFullYear(), shown]
  const first = Math.min(...known)
  const last = Math.max(...known)
  return Array.from({ length: last - first + 1 }, (_, index) => last - index)
}

// The year asked for, otherwise the latest year that has reports.
function selectedYear(data: WorkHoursData, requested: string | undefined): number {
  const year = Number(requested)
  if (Number.isInteger(year) && year >= MIN_YEAR && year <= MAX_YEAR) return year
  return data.entries.length > 0 ? Math.max(...data.entries.map((entry) => entry.year)) : new Date().getFullYear()
}

function DashboardView({ data, params, year }: { data: WorkHoursData; params: SearchParams; year: number }) {
  const month = MONTHS.find((candidate) => candidate === Number(params.month)) ?? null
  const employeeId = data.employees.find((employee) => employee.id === params.employee)?.id ?? null

  return (
    <div className="space-y-4">
      <WorkHoursFilters
        view="dashboard"
        year={year}
        years={yearOptions(data, year)}
        month={month}
        employeeId={employeeId}
        employees={data.employees}
      />
      <WorkHoursDashboard dashboard={buildDashboard(data.entries, data.employees, { year, month, employeeId })} year={year} month={month} />
    </div>
  )
}

function HoursView({ data, params, year }: { data: WorkHoursData; params: SearchParams; year: number }) {
  const month = MONTHS.find((candidate) => candidate === Number(params.month)) ?? new Date().getMonth() + 1
  const years = yearOptions(data, year)
  const reported = new Map(
    data.entries.filter((entry) => entry.year === year && entry.month === month).map((entry) => [entry.employeeId, entry])
  )
  // Someone set aside still shows in the months they were reported in.
  const rows = data.employees
    .filter((employee) => employee.isActive || reported.has(employee.id))
    .map((employee) => ({
      employeeId: employee.id,
      fullName: employee.fullName,
      hours: reported.get(employee.id)?.hours ?? null,
      hourlyCostAgorot: reported.get(employee.id)?.hourlyCostAgorot ?? employee.hourlyCostAgorot,
    }))
  // A fresh form whenever the month or what is saved for it changes.
  const formKey = `${year}-${month}-${rows.map((row) => `${row.employeeId}:${row.hours}`).join()}`

  return (
    <div className="space-y-4">
      <WorkHoursFilters view="hours" year={year} years={years} month={month} />
      <MonthHoursForm key={formKey} year={year} month={month} rows={rows} />
      <ExcelImport
        key={`month-${year}-${month}`}
        title={`ייבוא שעות ל${hebrewMonthName(month)} ${year}`}
        description="קובץ עם שתי עמודות: שם מלא ומספר שעות. שעות שכבר דווחו לאותו עובד בחודש הזה מוחלפות במה שבקובץ."
        target={{ kind: "month", year, month }}
      />
      <ExcelImport
        key={`year-${year}`}
        title="ייבוא נתונים היסטוריים לשנה"
        description="קובץ לשנה אחת: עמודת שם מלא ועמודה לכל חודש. אפשר גם עמודות שם מלא, חודש ומספר שעות. עמודת עלות לשעה היא רשות, ובלעדיה נלקחת העלות הנוכחית של העובד."
        target={{ kind: "year", year, years }}
      />
    </div>
  )
}

export default async function WorkHoursPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams
  const data = await loadWorkHours()
  const view = VIEWS.find((candidate) => candidate.key === params.view)?.key ?? "dashboard"
  const year = selectedYear(data, params.year)
  const withHistory = new Set([...data.entries.map((entry) => entry.employeeId), ...data.scheduledIds])

  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-extrabold text-stone-900">דיווחי שעות עבודה</h1>

      <nav aria-label="תצוגה" className="flex gap-2 flex-wrap">
        {VIEWS.map((candidate) => (
          <Link
            key={candidate.key}
            href={`/admin/work-hours?view=${candidate.key}`}
            aria-current={candidate.key === view ? "page" : undefined}
            className={`inline-flex items-center rounded-full px-5 min-h-11 text-base font-bold border transition-colors ${
              candidate.key === view ? "bg-wine text-white border-wine" : "bg-white text-stone-700 border-stone-200 hover:border-wine/40"
            }`}
          >
            {candidate.label}
          </Link>
        ))}
      </nav>

      {view === "dashboard" && <DashboardView data={data} params={params} year={year} />}
      {view === "hours" && <HoursView data={data} params={params} year={year} />}
      {view === "employees" && (
        <div className="space-y-4">
          <EmployeesList employees={data.employees.map((employee) => ({ ...employee, hasHistory: withHistory.has(employee.id) }))} />
          <ExcelImport
            title="ייבוא עובדים מאקסל"
            description="קובץ עם שתי עמודות: שם מלא ועלות לשעה. שם חדש נוסף לרשימה, ולשם קיים מתעדכנת העלות. חודשים שכבר דווחו נשארים בעלות שהייתה."
            target={{ kind: "employees" }}
          />
        </div>
      )}
    </div>
  )
}
