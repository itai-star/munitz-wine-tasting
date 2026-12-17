import { prisma } from "@/lib/prisma"
import { buildFinishedWineWorkbook } from "@/server/finished-wine-excel"

export const dynamic = "force-dynamic"

const XLSX_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

export async function GET(request: Request): Promise<Response> {
  const year = Number(new URL(request.url).searchParams.get("vintage"))
  if (!Number.isInteger(year)) {
    return Response.json({ error: "Invalid vintage" }, { status: 400 })
  }

  const vintage = await prisma.vintage.findUnique({ where: { year } })
  if (!vintage) {
    return Response.json({ error: "Vintage not found" }, { status: 404 })
  }

  const wines = await prisma.finishedWine.findMany({
    where: { vintageId: vintage.id },
    include: { block: { select: { name: true, variety: true } }, labTests: { orderBy: { testDate: "desc" } } },
    orderBy: [{ wineType: "asc" }, { tank: "asc" }],
  })

  const workbook = await buildFinishedWineWorkbook(wines)
  return new Response(new Uint8Array(workbook), {
    headers: {
      "Content-Type": XLSX_CONTENT_TYPE,
      "Content-Disposition": `attachment; filename="finished-wine-${year}.xlsx"`,
    },
  })
}
