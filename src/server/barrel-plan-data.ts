import { prisma } from "@/lib/prisma"
import { planBarrels } from "@/lib/barrel-plan"
import type { BarrelCombination, BarrelPlan, BarrelRecord, ManualMixedInput } from "@/lib/barrel-plan"
import { loadInBarrels } from "@/server/barrels-data"

export type PlanTank = BarrelRecord & { id: string; tank: string; vineyard: string | null; blockId: string | null }

export type BarrelPlanInput = {
  tanks: PlanTank[]
  combinations: BarrelCombination[]
  freshByVariety: Map<string, number>
  inBarrels: Map<string, number>
  inBarrelsByVineyard: Map<string, number>
  manualMixed: ManualMixedInput[]
}

// Everything the barrel plan of a vintage is worked out from. The finished wine screen, its workbook and the procurement
// screen all read it here, so that the three of them always agree on the number of barrels.
export async function loadBarrelPlanInput(vintage: { id: string; year: number }): Promise<BarrelPlanInput> {
  const [wines, stored, fresh, inBarrels, manual] = await Promise.all([
    prisma.finishedWine.findMany({ where: { vintageId: vintage.id }, include: { block: true, freshPortion: true }, orderBy: { createdAt: "desc" } }),
    prisma.barrelCombination.findMany({ orderBy: { createdAt: "asc" }, include: { varieties: { orderBy: { variety: "asc" } } } }),
    prisma.freshAllocation.findMany({ where: { vintageId: vintage.id } }),
    loadInBarrels(vintage.year),
    prisma.manualMixedBarrel.findMany({ where: { vintageId: vintage.id }, orderBy: { createdAt: "asc" }, include: { parts: { orderBy: { variety: "asc" }, include: { block: { select: { name: true } } } } } }),
  ])

  return {
    tanks: wines.map((wine) => ({
      ...wine,
      variety: wine.block?.variety ?? null,
      vineyard: wine.block?.name ?? null,
      freshLiters: wine.freshPortion?.liters ?? 0,
    })),
    combinations: stored.map((combination) => ({ id: combination.id, varieties: combination.varieties.map((entry) => entry.variety) })),
    freshByVariety: new Map(fresh.map((entry) => [entry.variety, entry.liters])),
    inBarrels: inBarrels.byVariety,
    inBarrelsByVineyard: inBarrels.byVineyard,
    manualMixed: manual.map((barrel) => ({
      id: barrel.id,
      count: barrel.count,
      barrelLiters: barrel.barrelLiters,
      parts: barrel.parts.map((part) => ({ variety: part.variety, vineyard: part.block?.name ?? null, liters: part.liters })),
    })),
  }
}

export function planFromInput(input: BarrelPlanInput): BarrelPlan {
  return planBarrels(input.tanks, input.combinations, input.freshByVariety, input.inBarrels, input.manualMixed, input.inBarrelsByVineyard)
}

export type PlannedAssignment = { id: string; barrelId: string; variety: string | null; mixedId: string | null }

export async function loadPlannedAssignments(vintageId: string): Promise<PlannedAssignment[]> {
  const rows = await prisma.plannedBarrelAssignment.findMany({ where: { vintageId }, orderBy: { createdAt: "asc" } })
  return rows.map((row) => ({ id: row.id, barrelId: row.barrelId, variety: row.variety, mixedId: row.mixedId }))
}
