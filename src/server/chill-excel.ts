import ExcelJS from "exceljs"
import { CHILL_RULES, seasonEnd, seasonStart } from "@/lib/chill"
import type { StationChill } from "@/server/chill-data"

const HEADER_FILL = "FFF5E6E8"

function addSheet(workbook: ExcelJS.Workbook, name: string, widths: number[], header: string[]): ExcelJS.Worksheet {
  const sheet = workbook.addWorksheet(name, { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] })
  sheet.columns = widths.map((width) => ({ width }))
  const row = sheet.addRow(header)
  row.font = { bold: true }
  row.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HEADER_FILL } }
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true }
  })
  return sheet
}

function asDate(date: string): Date {
  return new Date(`${date}T00:00:00.000Z`)
}

// The season as a workbook: a summary row per station, the running totals side by side for charting, every day of every
// station with its hours by temperature range, and the rules of the calculation.
export async function buildChillWorkbook(year: number, stations: StationChill[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook()

  const summary = addSheet(workbook, `סיכום ${year}`, [18, 14, 16, 14, 14, 14, 16, 18], ["תחנה", "כרם", "מנות קור מצטברות", "ימים עם נתונים", "שעות שנמדדו", "שעות חסרות", "תחילת הנתונים", "ממוצע רב שנתי"])
  for (const station of stations) {
    const average = station.average.find((point) => point.date === station.season.lastDate)?.average ?? null
    summary.addRow([
      station.name,
      station.block,
      station.season.daysWithData > 0 ? station.season.total : null,
      station.season.daysWithData,
      station.season.hoursMeasured,
      station.season.hoursMissing,
      station.season.firstDate ? asDate(station.season.firstDate) : null,
      average,
    ])
  }
  summary.getColumn(7).numFmt = "dd/mm/yyyy"

  const dates = stations[0]?.season.days.map((day) => day.date) ?? []
  const totals = addSheet(workbook, "מצטבר יומי", [14, ...stations.map(() => 16)], ["תאריך", ...stations.map((station) => station.name)])
  dates.forEach((date, index) => {
    totals.addRow([
      asDate(date),
      ...stations.map((station) => (station.season.firstDate !== null && date >= station.season.firstDate ? (station.season.days[index]?.cumulative ?? null) : null)),
    ])
  })
  totals.getColumn(1).numFmt = "dd/mm/yyyy"

  const daily = addSheet(
    workbook,
    "פירוט יומי",
    [14, 18, 12, 12, 14, 14, 12, 12, 12],
    ["תאריך", "תחנה", "שעות שנמדדו", "שעות מתחת ל-7", "שעות 7 עד 10", "שעות 10 עד 18", "שעות מעל 18", "מנות היום", "מצטבר"],
  )
  for (const station of stations) {
    for (const day of station.season.days) {
      if (day.hours === 0) continue
      daily.addRow([asDate(day.date), station.name, day.hours, day.cold, day.cool, day.mild, day.warm, day.points, day.cumulative])
    }
  }
  daily.getColumn(1).numFmt = "dd/mm/yyyy"

  const rules = addSheet(workbook, "כללי החישוב", [120], [`חורף ${year}: ${seasonStart(year)} עד ${seasonEnd(year)}`])
  for (const rule of CHILL_RULES) rules.addRow([rule]).alignment = { wrapText: true, vertical: "top" }

  workbook.creator = `מערכת הניהול של יקב מוניץ, מנות קור ${year}`
  return Buffer.from(await workbook.xlsx.writeBuffer())
}
