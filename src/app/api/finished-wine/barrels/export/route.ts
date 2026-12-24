import { prisma } from "@/lib/prisma"
import { canUse } from "@/lib/permissions"
import { getCurrentUser } from "@/server/auth/session"
import { buildBarrelPlanWorkbook } from "@/server/barrel-plan-excel"
import { loadBarrelPlanInput, planFromInput } from "@/server/barrel-plan-data"

export const dynamic = "force-dynamic"

const XLSX_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

export async function GET(request: Request): Promise<Response> {
  const user = await getCurrentUser()
  if (!user || !canUse(user, "HARVEST")) return Response.json({ error: "אין הרשאה" }, { status: 403 })

  const year = Number(new URL(request.url).searchParams.get("vintage"))
  const vintage = Number.isInteger(year) && year > 0 ? await prisma.vintage.findUnique({ where: { year } }) : null
  if (!vintage) return Response.json({ error: "הבציר לא נמצא" }, { status: 404 })

  const input = await loadBarrelPlanInput(vintage)
  const workbook = await buildBarrelPlanWorkbook({
    vintageLabel: vintage.label,
    tanks: input.tanks,
    combinations: input.combinations,
    plan: planFromInput(input),
  })
  return new Response(new Uint8Array(workbook), {
    headers: {
      "Content-Type": XLSX_CONTENT_TYPE,
      "Content-Disposition": `attachment; filename="barrel-plan-${vintage.year}.xlsx"`,
    },
  })
}
