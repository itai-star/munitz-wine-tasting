export const MAX_HOURLY_COST_SHEKELS = 1000
export const MAX_MONTH_HOURS = 744
export const MIN_YEAR = 2015
export const MAX_YEAR = 2100
export const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]

export function cleanName(name: string): string {
  return name.replace(/\s+/g, " ").trim()
}

// Names are matched without quotation marks and letter case, so small typing differences find the same person.
export function employeeNameKey(name: string): string {
  return cleanName(name.replace(/["'״׳`]/g, "")).toLowerCase()
}

export type EmployeeRow = {
  id: string
  fullName: string
  hourlyCostAgorot: number
  isActive: boolean
}

export type HoursRow = {
  employeeId: string
  year: number
  month: number
  hours: number
  hourlyCostAgorot: number
}

export function entryCostAgorot(entry: Pick<HoursRow, "hours" | "hourlyCostAgorot">): number {
  return Math.round(entry.hours * entry.hourlyCostAgorot)
}

export type Totals = { hours: number; costAgorot: number; employees: number; perHourAgorot: number | null }

export type MonthFigures = {
  month: number
  hours: number
  costAgorot: number
  previousHours: number
  previousCostAgorot: number
}

export type EmployeeFigures = { employeeId: string; name: string; hours: number; costAgorot: number }

export type DashboardFilter = { year: number; month: number | null; employeeId: string | null }

export type Dashboard = {
  totals: Totals
  // The same months a year earlier, so a year that is still running is compared fairly.
  previous: Totals
  byMonth: MonthFigures[]
  byEmployee: EmployeeFigures[]
}

function totalsOf(entries: HoursRow[]): Totals {
  const hours = entries.reduce((sum, entry) => sum + entry.hours, 0)
  const costAgorot = entries.reduce((sum, entry) => sum + entryCostAgorot(entry), 0)
  return {
    hours,
    costAgorot,
    employees: new Set(entries.map((entry) => entry.employeeId)).size,
    perHourAgorot: hours > 0 ? Math.round(costAgorot / hours) : null,
  }
}

export function buildDashboard(entries: HoursRow[], employees: EmployeeRow[], filter: DashboardFilter): Dashboard {
  const mine = entries.filter((entry) => filter.employeeId === null || entry.employeeId === filter.employeeId)
  const thisYear = mine.filter((entry) => entry.year === filter.year)
  const lastYear = mine.filter((entry) => entry.year === filter.year - 1)

  const selected = thisYear.filter((entry) => filter.month === null || entry.month === filter.month)
  const reportedMonths = new Set(entries.filter((entry) => entry.year === filter.year).map((entry) => entry.month))
  const comparable = lastYear.filter((entry) => (filter.month === null ? reportedMonths.has(entry.month) : entry.month === filter.month))

  const byMonth = MONTHS.map((month) => {
    const now = totalsOf(thisYear.filter((entry) => entry.month === month))
    const before = totalsOf(lastYear.filter((entry) => entry.month === month))
    return { month, hours: now.hours, costAgorot: now.costAgorot, previousHours: before.hours, previousCostAgorot: before.costAgorot }
  })

  const names = new Map(employees.map((employee) => [employee.id, employee.fullName]))
  const byEmployee = [...new Set(selected.map((entry) => entry.employeeId))]
    .map((employeeId) => {
      const totals = totalsOf(selected.filter((entry) => entry.employeeId === employeeId))
      return { employeeId, name: names.get(employeeId) ?? "", hours: totals.hours, costAgorot: totals.costAgorot }
    })
    .sort((a, b) => b.costAgorot - a.costAgorot || a.name.localeCompare(b.name, "he"))

  return { totals: totalsOf(selected), previous: totalsOf(comparable), byMonth, byEmployee }
}
