import { selectedCodes } from "@/lib/promo"
import { getCurrentUser } from "@/server/auth/session"
import { loadPromoOrders } from "@/server/promo-data"
import { buildPromoWorkbook } from "@/server/promo-excel"

export const dynamic = "force-dynamic"

const XLSX_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

export async function GET(request: Request): Promise<Response> {
  const user = await getCurrentUser()
  if (!user || user.role !== "ADMIN") return Response.json({ error: "אין הרשאה" }, { status: 403 })

  const codes = selectedCodes(new URL(request.url).searchParams.getAll("promo"))
  const workbook = await buildPromoWorkbook(await loadPromoOrders(codes))
  return new Response(new Uint8Array(workbook), {
    headers: {
      "Content-Type": XLSX_CONTENT_TYPE,
      "Content-Disposition": 'attachment; filename="promo-orders.xlsx"',
    },
  })
}
