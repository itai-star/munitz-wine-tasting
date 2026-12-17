import ExcelJS from "exceljs"
import { FINISHED_WINE_TYPE_LABELS, summarizeStageVolumes } from "@/lib/finished-wine-volumes"
import { splitByColor } from "@/lib/wine-color-groups"
import { averageWineEfficiency, calculateWineEfficiency } from "@/lib/wine-efficiency"
import type { FinishedWine, LabTest } from "@prisma/client"

export type ExportedWine = FinishedWine & {
  block: { name: string; variety: string } | null
  labTests: LabTest[]
}

const HEADER_FILL = "FFF5E6E8"
const KG_FORMAT = "#,##0"
const PERCENT_FORMAT = "0.0%"
const DATE_FORMAT = "dd/mm/yyyy"

// The columns of a lab test, shared by the latest result on each tank and by the full list.
const TEST_COLUMNS: { header: string; value: (test: LabTest) => string | number | Date | null }[] = [
  { header: "תאריך בדיקה", value: (test) => test.testDate },
  { header: "מעבדה", value: (test) => test.lab },
  { header: "Ethanol", value: (test) => test.ethanol },
  { header: "pH", value: (test) => test.ph },
  { header: "Total Acid", value: (test) => test.totalAcid },
  { header: "Volatile", value: (test) => test.volatile },
  { header: "Malic Acid", value: (test) => test.malicAcid },
  { header: "Density", value: (test) => test.density },
  { header: "RS / Bx", value: (test) => test.rsBx },
  { header: "CO2", value: (test) => test.co2 },
  { header: "הערות", value: (test) => test.notes },
  { header: "פעולות לביצוע", value: (test) => test.actionItems },
]

function addSheet(workbook: ExcelJS.Workbook, name: string, widths: number[]): ExcelJS.Worksheet {
  const sheet = workbook.addWorksheet(name, { views: [{ rightToLeft: true }] })
  sheet.columns = widths.map((width) => ({ width }))
  return sheet
}

function addHeader(sheet: ExcelJS.Worksheet, titles: string[]): void {
  const row = sheet.addRow(titles)
  row.font = { bold: true }
  row.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HEADER_FILL } }
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true }
  })
}

function fraction(percent: number | null): number | null {
  return percent == null ? null : percent / 100
}

function typeLabel(wine: ExportedWine): string {
  return wine.wineType ? FINISHED_WINE_TYPE_LABELS[wine.wineType] : ""
}

function formatDates(row: ExcelJS.Row): void {
  row.eachCell((cell) => {
    if (cell.value instanceof Date) cell.numFmt = DATE_FORMAT
  })
}

function addWinesSheet(workbook: ExcelJS.Workbook, wines: ExportedWine[]): void {
  const titles = [
    "מכל", "סוג יין", "כרם", "זן", 'נבצר (ק"ג)',
    "ליטר אחרי פראס", "מיצוי אחרי פראס", "ליטר אחרי שפייה 1", "מיצוי אחרי שפייה 1", "ליטר אחרי שפייה 2", "מיצוי אחרי שפייה 2",
    ...TEST_COLUMNS.map((column) => column.header),
  ]
  const sheet = addSheet(workbook, "יין מוכן", titles.map((title, index) => (index < 4 || title === "הערות" ? 20 : 14)))
  addHeader(sheet, titles)

  for (const wine of wines) {
    const efficiency = calculateWineEfficiency(wine)
    const latest = wine.labTests[0]
    const row = sheet.addRow([
      wine.tank,
      typeLabel(wine),
      wine.block?.name ?? "",
      wine.block?.variety ?? "",
      wine.harvestedWeightKg,
      wine.litersAfterPressing,
      fraction(efficiency.afterPressing),
      wine.litersAfterFirstRacking,
      fraction(efficiency.afterFirstRacking),
      wine.litersAfterSecondRacking,
      fraction(efficiency.afterSecondRacking),
      ...TEST_COLUMNS.map((column) => (latest ? column.value(latest) : null)),
    ])
    for (const column of [5, 6, 8, 10]) row.getCell(column).numFmt = KG_FORMAT
    for (const column of [7, 9, 11]) row.getCell(column).numFmt = PERCENT_FORMAT
    formatDates(row)
  }
}

function addTestsSheet(workbook: ExcelJS.Workbook, wines: ExportedWine[]): void {
  const titles = ["מכל", "סוג יין", ...TEST_COLUMNS.map((column) => column.header)]
  const sheet = addSheet(workbook, "בדיקות מעבדה", titles.map(() => 16))
  addHeader(sheet, titles)
  for (const wine of wines) {
    for (const test of wine.labTests) {
      formatDates(sheet.addRow([wine.tank, typeLabel(wine), ...TEST_COLUMNS.map((column) => column.value(test))]))
    }
  }
}

function addSummarySheet(workbook: ExcelJS.Workbook, wines: ExportedWine[]): void {
  const sheet = addSheet(workbook, "סיכום", [24, 18, 18, 18, 14])
  addHeader(sheet, ["שלב", "סוג יין", "ליטר", "מכלים שנמדדו", "נתון"])
  for (const stage of summarizeStageVolumes(wines)) {
    for (const entry of stage.types) {
      const label = entry.type === "UNSET" ? "ללא סוג" : FINISHED_WINE_TYPE_LABELS[entry.type]
      const row = sheet.addRow([stage.label, label, entry.liters, `${entry.measured} מתוך ${entry.tanks}`, entry.isFinal ? "סופי" : "חלקי"])
      row.getCell(3).numFmt = KG_FORMAT
    }
  }

  sheet.addRow([])
  addHeader(sheet, ["מיצוי ממוצע", "אחרי פראס", "אחרי שפייה 1", "אחרי שפייה 2"])
  for (const group of splitByColor(wines)) {
    const average = averageWineEfficiency(group.records)
    const row = sheet.addRow([group.label, fraction(average.afterPressing), fraction(average.afterFirstRacking), fraction(average.afterSecondRacking)])
    for (const column of [2, 3, 4]) row.getCell(column).numFmt = PERCENT_FORMAT
  }
}

export async function buildFinishedWineWorkbook(wines: ExportedWine[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook()
  addWinesSheet(workbook, wines)
  addTestsSheet(workbook, wines)
  addSummarySheet(workbook, wines)
  return Buffer.from(await workbook.xlsx.writeBuffer())
}
