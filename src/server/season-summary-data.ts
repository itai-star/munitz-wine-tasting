import { prisma } from "@/lib/prisma"
import { splitByColor } from "@/lib/wine-color-groups"
import {
  calculateExtractionByVariety,
  calculateTotalExtraction,
  groupIntakeByVarietyAndWeek,
  sumIntakeByVariety,
  type IntakeByVarietyAndWeek,
  type ExtractionGroup,
  type VarietyWeightRow,
} from "@/lib/season-summary"

export type SeasonSummaryData = IntakeByVarietyAndWeek & {
  varietyTotals: VarietyWeightRow[]
  extractionGroups: ExtractionGroup[]
}

export async function loadSeasonSummary(vintageId: string): Promise<SeasonSummaryData> {
  const [intakes, finishedWines] = await Promise.all([
    prisma.grapeIntake.findMany({
      where: { vintageId },
      include: { block: { select: { variety: true } } },
    }),
    prisma.finishedWine.findMany({
      where: { vintageId, blockId: { not: null } },
      include: { block: { select: { variety: true } } },
    }),
  ])

  const intakeRecords = intakes.map((intake) => ({
    intakeDate: intake.intakeDate,
    totalWeightKg: intake.totalWeightKg,
    variety: intake.block.variety,
  }))

  const finishedWineRecords = finishedWines
    .filter(
      (wine): wine is typeof wine & { block: { variety: string } } => wine.block !== null
    )
    .map((wine) => ({
      variety: wine.block.variety,
      wineType: wine.wineType,
      harvestedWeightKg: wine.harvestedWeightKg,
      litersAfterPressing: wine.litersAfterPressing,
      litersAfterFirstRacking: wine.litersAfterFirstRacking,
      litersAfterSecondRacking: wine.litersAfterSecondRacking,
    }))

  return {
    ...groupIntakeByVarietyAndWeek(intakeRecords),
    varietyTotals: sumIntakeByVariety(intakeRecords),
    extractionGroups: splitByColor(finishedWineRecords).map(({ key, label, records }) => ({
      key,
      label,
      rows: calculateExtractionByVariety(records),
      total: calculateTotalExtraction(records),
    })),
  }
}
