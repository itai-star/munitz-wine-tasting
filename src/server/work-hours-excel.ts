import ExcelJS from "exceljs"
import { monthOfSheetName } from "@/lib/sales-summary"
import { normalizeHeader } from "@/lib/vineyard-excel"
import { MAX_HOURLY_COST_SHEKELS, MAX_MONTH_HOURS, MONTHS, cleanName, employeeNameKey } from "@/lib/work-hours"
import { hebrewMonthName } from "@/lib/credit"

const HEADER_SEARCH_ROWS = 15
const HEADER_FILL = "FFF5E6E8"
const TOTAL_LABEL = /^סה["'״׳]?כ/

const NAME_HEADERS = ["שםמלא", "שם", "שםהעובד", "עובד"]
const COST_HEADERS = ["עלותלשעה", "עלותשעה", "תעריף", "תעריףלשעה", "שכרלשעה"]
const HOURS_HEADERS = ["מספרשעות", "שעות", "סהכשעות", "שעותעבודה"]
const MONTH_HEADERS = ["חודש"]

export const NAME_TITLE = "שם מלא"
export const COST_TITLE = "עלות לשעה"
export const HOURS_TITLE = "מספר שעות"

export type RowError = { sheet: string; row: number; message: string }

export type ParsedEmployee = { fullName: string; costShekels: number }

export type ParsedHours = {
  sheet: string
  row: number
  fullName: string
  month: number
  hours: number
  costShekels: number | null
}

export type ParsedFile<T> = { rows: T[]; errors: RowError[]; foundSheets: number }

function rawValue(cell: ExcelJS.Cell): unknown {
  const value = cell.value
  if (value && typeof value === "object" && !(value instanceof Date)) {
    if ("result" in value) return value.result
    if ("richText" in value) return value.richText.map((part) => part.text).join("")
    if ("text" in value) return value.text
  }
  return value
}

function textOf(cell: ExcelJS.Cell): string {
  const value = rawValue(cell)
  return value === null || value === undefined ? "" : String(value).trim()
}

// A figure, a figure typed as text, or nothing. NaN marks a cell that holds something else.
function numberOf(value: unknown): number | null {
  if (value === null || value === undefined) return null
  if (typeof value === "number") return value
  const text = String(value).replace(/[,\s₪]/g, "")
  return text === "" ? null : Number(text)
}

// Time sheets often hold hours as a duration, which Excel stores as a date counted from the end of 1899.
function hoursOf(cell: ExcelJS.Cell): number | null {
  const value = rawValue(cell)
  if (value instanceof Date) {
    const hours = (value.getTime() - Date.UTC(1899, 11, 30)) / 3_600_000
    return value.getUTCFullYear() <= 1900 ? Math.round(hours * 100) / 100 : Number.NaN
  }
  const clock = typeof value === "string" ? value.trim().match(/^(\d{1,3}):([0-5]\d)$/) : null
  if (clock) return Math.round((Number(clock[1]) + Number(clock[2]) / 60) * 100) / 100
  return numberOf(value)
}

// The month as a number, a Hebrew name, a date, or "month/year".
function monthOf(cell: ExcelJS.Cell, year: number): number | string {
  const value = rawValue(cell)
  if (value instanceof Date) {
    return value.getUTCFullYear() === year ? value.getUTCMonth() + 1 : `התאריך אינו בשנת ${year}`
  }
  const text = textOf(cell)
  const withYear = text.match(/^(\d{1,2})[./-](\d{4})$/)
  if (withYear && Number(withYear[2]) !== year) return `התאריך אינו בשנת ${year}`
  const month = monthOfSheetName(text) ?? Number(withYear ? withYear[1] : text)
  return MONTHS.includes(month) ? month : `החודש "${text}" אינו מוכר`
}

type Layout = {
  headerRow: number
  name: number
  cost: number | null
  hours: number | null
  month: number | null
  monthColumns: { column: number; month: number }[]
}

function findLayout(sheet: ExcelJS.Worksheet): Layout | null {
  for (let headerRow = 1; headerRow <= Math.min(HEADER_SEARCH_ROWS, sheet.rowCount); headerRow++) {
    const found: Omit<Layout, "name"> & { name: number | null } = {
      headerRow, name: null, cost: null, hours: null, month: null, monthColumns: [],
    }
    sheet.getRow(headerRow).eachCell((cell, column) => {
      const header = normalizeHeader(textOf(cell).replace(/\(.*?\)|₪/g, ""))
      const month = monthOfSheetName(header)
      if (NAME_HEADERS.includes(header)) found.name ??= column
      else if (COST_HEADERS.includes(header)) found.cost ??= column
      else if (HOURS_HEADERS.includes(header)) found.hours ??= column
      else if (MONTH_HEADERS.includes(header)) found.month ??= column
      else if (month !== null) found.monthColumns.push({ column, month })
    })
    if (found.name !== null) return { ...found, name: found.name }
  }
  return null
}

async function loadSheets(data: ArrayBuffer): Promise<{ sheet: ExcelJS.Worksheet; layout: Layout }[]> {
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(data)
  return workbook.worksheets.flatMap((sheet) => {
    const layout = findLayout(sheet)
    return layout ? [{ sheet, layout }] : []
  })
}

function dataRows(sheet: ExcelJS.Worksheet, layout: Layout): { row: ExcelJS.Row; number: number; fullName: string }[] {
  const rows = []
  for (let number = layout.headerRow + 1; number <= sheet.rowCount; number++) {
    const row = sheet.getRow(number)
    const fullName = cleanName(textOf(row.getCell(layout.name)))
    if (fullName && !TOTAL_LABEL.test(fullName)) rows.push({ row, number, fullName })
  }
  return rows
}

// An empty cost cell gives null; anything that is not a sensible rate gives an error message.
function costOf(row: ExcelJS.Row, column: number | null): number | null | string {
  if (column === null) return null
  const cost = numberOf(rawValue(row.getCell(column)))
  if (cost === null) return null
  if (!(cost > 0 && cost <= MAX_HOURLY_COST_SHEKELS)) return `העלות לשעה חייבת להיות בין 1 ל-${MAX_HOURLY_COST_SHEKELS}`
  return cost
}

function hoursProblem(hours: number): string | null {
  return hours >= 0 && hours <= MAX_MONTH_HOURS ? null : `מספר השעות חייב להיות בין 0 ל-${MAX_MONTH_HOURS}`
}

export async function parseEmployeesFile(data: ArrayBuffer): Promise<ParsedFile<ParsedEmployee>> {
  const sheets = (await loadSheets(data)).filter(({ layout }) => layout.cost !== null)
  const rows: ParsedEmployee[] = []
  const errors: RowError[] = []
  const seen = new Set<string>()

  for (const { sheet, layout } of sheets) {
    for (const { row, number, fullName } of dataRows(sheet, layout)) {
      const fail = (message: string) => errors.push({ sheet: sheet.name, row: number, message })
      const cost = costOf(row, layout.cost)
      if (typeof cost === "string") fail(cost)
      else if (cost === null) fail(`חסרה עלות לשעה עבור ${fullName}`)
      else if (seen.has(employeeNameKey(fullName))) fail(`${fullName} מופיע יותר מפעם אחת`)
      else {
        seen.add(employeeNameKey(fullName))
        rows.push({ fullName, costShekels: cost })
      }
    }
  }
  return { rows, errors, foundSheets: sheets.length }
}

// The hours of one month: a name and a number on every row.
export async function parseMonthHoursFile(data: ArrayBuffer, month: number): Promise<ParsedFile<ParsedHours>> {
  const sheets = (await loadSheets(data)).filter(({ layout }) => layout.hours !== null)
  const collected = new HoursCollector()

  for (const { sheet, layout } of sheets) {
    for (const { row, number, fullName } of dataRows(sheet, layout)) {
      collected.add(sheet.name, number, fullName, month, hoursOf(row.getCell(layout.hours!)), costOf(row, layout.cost))
    }
  }
  return collected.result(sheets.length)
}

// A year of history, in one of three layouts: a column for each month, a month column with an hours
// column, or a sheet for each month named after it.
export async function parseYearHoursFile(data: ArrayBuffer, year: number): Promise<ParsedFile<ParsedHours>> {
  const sheets = await loadSheets(data)
  const collected = new HoursCollector()
  let foundSheets = 0

  for (const { sheet, layout } of sheets) {
    const sheetMonth = monthOfSheetName(sheet.name)
    if (layout.monthColumns.length > 0) {
      for (const { row, number, fullName } of dataRows(sheet, layout)) {
        for (const { column, month } of layout.monthColumns) {
          const hours = hoursOf(row.getCell(column))
          if (hours !== null) collected.add(sheet.name, number, fullName, month, hours, costOf(row, layout.cost))
        }
      }
    } else if (layout.hours !== null && (layout.month !== null || sheetMonth !== null)) {
      for (const { row, number, fullName } of dataRows(sheet, layout)) {
        const month = layout.month === null ? sheetMonth! : monthOf(row.getCell(layout.month), year)
        if (typeof month === "string") collected.fail(sheet.name, number, month)
        else collected.add(sheet.name, number, fullName, month, hoursOf(row.getCell(layout.hours)), costOf(row, layout.cost))
      }
    } else continue
    foundSheets += 1
  }
  return collected.result(foundSheets)
}

class HoursCollector {
  private readonly rows: ParsedHours[] = []
  private readonly errors: RowError[] = []
  private readonly seen = new Set<string>()

  fail(sheet: string, row: number, message: string): void {
    this.errors.push({ sheet, row, message })
  }

  add(sheet: string, row: number, fullName: string, month: number, hours: number | null, cost: number | null | string): void {
    if (hours === null) return
    const problem = hoursProblem(hours)
    const key = `${employeeNameKey(fullName)}|${month}`
    if (problem) this.fail(sheet, row, problem)
    else if (typeof cost === "string") this.fail(sheet, row, cost)
    else if (this.seen.has(key)) this.fail(sheet, row, `${fullName} מופיע פעמיים בחודש ${hebrewMonthName(month)}`)
    else {
      this.seen.add(key)
      this.rows.push({ sheet, row, fullName, month, hours, costShekels: cost })
    }
  }

  result(foundSheets: number): ParsedFile<ParsedHours> {
    return { rows: this.rows, errors: this.errors, foundSheets }
  }
}

export type TemplateKind = "employees" | "month" | "year"

export async function buildTemplate(kind: TemplateKind, names: string[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet(kind === "employees" ? "עובדים" : "שעות", { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] })
  const titles = {
    employees: [NAME_TITLE, COST_TITLE],
    month: [NAME_TITLE, HOURS_TITLE],
    year: [NAME_TITLE, ...MONTHS.map(hebrewMonthName), COST_TITLE],
  }[kind]

  sheet.columns = titles.map((_, index) => ({ width: index === 0 ? 26 : 14 }))
  const header = sheet.addRow(titles)
  header.font = { bold: true }
  header.eachCell((cell) => (cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HEADER_FILL } }))
  // The employee list is filled in already, so only the figures have to be typed.
  if (kind !== "employees") for (const name of names) sheet.addRow([name])

  return Buffer.from(await workbook.xlsx.writeBuffer())
}
