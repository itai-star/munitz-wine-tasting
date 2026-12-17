import { prisma } from "@/lib/prisma"
import { buildTemplate } from "@/server/work-hours-excel"

export const dynamic = "force-dynamic"

const XLSX_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
const KINDS = ["employees", "month", "year"] as const

export async function GET(request: Request): Promise<Response> {
  const requested = new URL(request.url).searchParams.get("kind")
  const kind = KINDS.find((candidate) => candidate === requested)
  if (!kind) return Response.json({ error: "Invalid kind" }, { status: 400 })

  const employees = await prisma.employee.findMany({
    where: kind === "month" ? { isActive: true } : {},
    orderBy: { fullName: "asc" },
    select: { fullName: true },
  })

  const workbook = await buildTemplate(kind, employees.map((employee) => employee.fullName))
  return new Response(new Uint8Array(workbook), {
    headers: {
      "Content-Type": XLSX_CONTENT_TYPE,
      "Content-Disposition": `attachment; filename="work-hours-${kind}.xlsx"`,
    },
  })
}
