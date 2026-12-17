import ExcelJS from "exceljs"
import { findPromo, findTier } from "@/lib/promo"
import { totalByWine } from "@/server/promo-data"
import type { PromoOrderRow } from "@/server/promo-data"

const HEADER_FILL = "FFF5E6E8"
const DETAIL_HEADERS = ["הזמנה", "תאריך", "שם מלא", "טלפון", "מייל", "כתובת", "הערה", "קוד מבצע", "שם המבצע", "מדרגה", "בקבוקים", "לתשלום", "הנחה", "טופל"]
const DETAIL_WIDTHS = [9, 18, 22, 16, 28, 36, 28, 12, 24, 14, 10, 11, 10, 7]

function addSheet(workbook: ExcelJS.Workbook, name: string, headers: string[], widths: number[]): ExcelJS.Worksheet {
  const sheet = workbook.addWorksheet(name, { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] })
  sheet.columns = widths.map((width) => ({ width }))
  const header = sheet.addRow(headers)
  header.font = { bold: true }
  header.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HEADER_FILL } }
    cell.alignment = { wrapText: true, vertical: "middle" }
  })
  return sheet
}

function detailCells(order: PromoOrderRow): (string | number)[] {
  return [
    order.number,
    order.createdAt.toLocaleString("he-IL", { timeZone: "Asia/Jerusalem" }),
    order.fullName,
    order.phone,
    order.email,
    order.address,
    order.notes ?? "",
    order.promoCode,
    findPromo(order.promoCode)?.name ?? "",
    findTier(findPromo(order.promoCode), order.tier)?.title ?? String(order.tier),
    order.bottleCount,
    order.total,
    order.discount,
    order.isHandled ? "כן" : "",
  ]
}

// One row per order with a column per wine, and a second sheet with the totals to prepare.
export async function buildPromoWorkbook(orders: PromoOrderRow[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook()
  const totals = totalByWine(orders)
  const wines = totals.map((total) => total.wineName)
  const sheet = addSheet(workbook, "הזמנות", [...DETAIL_HEADERS, ...wines], [...DETAIL_WIDTHS, ...wines.map(() => 14)])

  for (const order of [...orders].reverse()) {
    const perWine = wines.map((wine) => {
      const quantity = order.items.filter((item) => item.wineName === wine).reduce((sum, item) => sum + item.quantity, 0)
      return quantity || ""
    })
    sheet.addRow([...detailCells(order), ...perWine])
  }

  const summary = addSheet(workbook, "סיכום לפי יין", ["יין", "בקבוקים"], [28, 12])
  for (const total of totals) summary.addRow([total.wineName, total.quantity])

  return Buffer.from(await workbook.xlsx.writeBuffer())
}
