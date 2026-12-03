import { canUse } from "@/lib/permissions"
import { getCurrentUser } from "@/server/auth/session"
import { loadChill } from "@/server/chill-data"
import { buildChillWorkbook } from "@/server/chill-excel"

export const dynamic = "force-dynamic"

const XLSX_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

export async function GET(request: Request): Promise<Response> {
  const user = await getCurrentUser()
  if (!user || !canUse(user, "REMOTE_CONTROL")) return Response.json({ error: "אין הרשאה" }, { status: 403 })

  const requested = Number(new URL(request.url).searchParams.get("season"))
  const { year, stations } = await loadChill(Number.isInteger(requested) && requested > 0 ? requested : null)
  const workbook = await buildChillWorkbook(year, stations)
  return new Response(new Uint8Array(workbook), {
    headers: {
      "Content-Type": XLSX_CONTENT_TYPE,
      "Content-Disposition": `attachment; filename="chill-portions-${year}.xlsx"`,
    },
  })
}
