import Link from "next/link"
import { prisma } from "@/lib/prisma"
import { CreateVintageForm } from "@/components/vineyard/create-vintage-form"
import { FinishedWineAverageChart } from "@/components/finished-wine/finished-wine-charts"
import { FinishedWineVolumes } from "@/components/finished-wine/finished-wine-volumes"
import { FinishedWineBarrels } from "@/components/finished-wine/finished-wine-barrels"
import { loadBarrels, loadRetiredBarrelIds } from "@/server/barrels-data"
import { loadBarrelPlanInput, loadPlannedAssignments } from "@/server/barrel-plan-data"
import { LabTestExcelImport } from "@/components/lab-test/lab-test-excel-import"
import { calculateWineEfficiency } from "@/lib/wine-efficiency"
import { CollapsibleSection } from "@/components/layout/collapsible-section"
import { splitByColor } from "@/lib/wine-color-groups"

export const dynamic = "force-dynamic"

export default async function FinishedWinePage({
  searchParams,
}: {
  searchParams: Promise<{ vintage?: string }>
}) {
  const { vintage: vintageParam } = await searchParams
  const vintages = await prisma.vintage.findMany({ orderBy: { year: "desc" } })

  if (vintages.length === 0) {
    return (
      <div>
        <h1 className="text-2xl font-bold text-stone-800 mb-6">יין מוכן</h1>
        <p className="text-stone-500 mb-4">
          יש ליצור עונה/בציר ראשון לפני רישום יין מוכן.
        </p>
        <CreateVintageForm />
      </div>
    )
  }

  const selectedVintage =
    vintages.find((v) => v.year === Number(vintageParam)) ?? vintages[0]

  const wines = await prisma.finishedWine.findMany({
    where: { vintageId: selectedVintage.id },
    include: {
      block: true,
      labTests: { orderBy: { testDate: "desc" }, take: 1 },
    },
    orderBy: { createdAt: "desc" },
  })

  const [planInput, assignments, allBarrels, retiredBarrelIds, freshAllocations, redVarieties] = await Promise.all([
    loadBarrelPlanInput(selectedVintage),
    loadPlannedAssignments(selectedVintage.id),
    loadBarrels(),
    loadRetiredBarrelIds(selectedVintage.year),
    prisma.freshAllocation.findMany({ where: { vintageId: selectedVintage.id }, orderBy: { variety: "asc" } }),
    // Only red wine goes into barrels, so a variety is offered once any vintage has a red finished wine of it.
    prisma.vineyardBlock.findMany({
      where: { finishedWines: { some: { wineType: "RED" } } },
      select: { variety: true },
      distinct: ["variety"],
      orderBy: { variety: "asc" },
    }),
  ])

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-stone-800">יין מוכן — {selectedVintage.label}</h1>
        <div className="flex gap-4 items-center flex-wrap">
          <a
            href={`/api/finished-wine/export?vintage=${selectedVintage.year}`}
            download
            className="border border-stone-300 text-stone-700 px-4 py-2 rounded-lg hover:bg-stone-50 transition-colors text-sm font-medium"
          >
            ייצוא לאקסל
          </a>
          <Link
            href="/admin/finished-wine/new"
            className="hidden md:inline-block bg-wine text-white px-4 py-2 rounded-lg hover:bg-wine-dark transition-colors text-sm font-medium"
          >
            + רשומה חדשה
          </Link>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {splitByColor(wines).map((group) => (
          <FinishedWineAverageChart key={group.key} title={group.label} records={group.records} />
        ))}
      </div>

      <FinishedWineVolumes records={wines} />

      <FinishedWineBarrels
        vintageId={selectedVintage.id}
        vintageYear={selectedVintage.year}
        freshEntries={freshAllocations.map((entry) => ({ id: entry.id, variety: entry.variety, liters: entry.liters }))}
        inBarrels={Array.from(planInput.inBarrels, ([variety, liters]) => ({ variety, liters }))}
        inBarrelsByVineyard={Array.from(planInput.inBarrelsByVineyard, ([key, liters]) => ({ key, liters }))}
        records={planInput.tanks}
        combinations={planInput.combinations}
        manualMixed={planInput.manualMixed}
        allBarrels={allBarrels}
        retiredBarrelIds={Array.from(retiredBarrelIds)}
        assignments={assignments}
        allVarieties={redVarieties.map((block) => block.variety)}
      />

      <LabTestExcelImport vintageId={selectedVintage.id} />

      {wines.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl shadow-sm border border-stone-200">
          <p className="text-stone-500 text-lg">אין עדיין רשומות יין מוכן לעונה זו</p>
        </div>
      ) : (
        <CollapsibleSection title={`מכלי היין (${wines.length})`}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {wines.map((wine) => {
            const efficiency = calculateWineEfficiency(wine)
            const stages = [
              { label: "פראס", value: efficiency.afterPressing },
              { label: "שפייה 1", value: efficiency.afterFirstRacking },
              { label: "שפייה 2", value: efficiency.afterSecondRacking },
            ].filter((s) => s.value != null)
            const latestTest = wine.labTests[0]

            return (
              <Link
                key={wine.id}
                href={`/admin/finished-wine/${wine.id}`}
                className="bg-white rounded-xl shadow-sm border border-stone-200 p-4 hover:border-wine/40 transition-colors"
              >
                <p className="font-medium text-stone-800">{wine.tank}</p>
                <p className="text-base font-bold text-stone-800 mt-1">
                  {wine.block && `כרם ${wine.block.name} `}
                  נבצרו <bdi>{wine.harvestedWeightKg}</bdi>{" "}ק&quot;ג
                </p>
                {stages.length > 0 && (
                  <p className="text-xs text-stone-400 mt-2">
                    {stages.map((s) => `${s.label} ${s.value!.toFixed(1)}%`).join(" · ")}
                  </p>
                )}
                <dl className="mt-3 pt-3 border-t border-stone-100 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <dt className="text-stone-400">תאריך בדיקה אחרונה</dt>
                    <dd className="text-stone-700 mt-0.5">
                      <bdi>{latestTest ? latestTest.testDate.toLocaleDateString("he-IL") : "—"}</bdi>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-stone-400">Malic Acid</dt>
                    <dd
                      className="text-stone-700 mt-0.5 line-clamp-2 break-words"
                      title={latestTest?.malicAcid == null ? (latestTest?.notes ?? undefined) : undefined}
                    >
                      <bdi>{latestTest?.malicAcid ?? latestTest?.notes ?? "—"}</bdi>
                    </dd>
                  </div>
                </dl>
              </Link>
            )
          })}
        </div>
        </CollapsibleSection>
      )}
    </div>
  )
}
