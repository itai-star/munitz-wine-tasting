"use server"

import { revalidatePath } from "next/cache"
import { Prisma } from "@prisma/client"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { BARREL_LITERS, neededLitersOf } from "@/lib/barrel-plan"
import { MAX_BARREL_LITERS, MIN_BARREL_LITERS } from "@/lib/barrel-room"
import { requirePermission } from "@/server/auth/guards"
import { ok, err } from "@/types"
import type { Result } from "@/types"

const PAGE = "/admin/finished-wine"
const MAX_LITERS = 1_000_000
const MAX_COUNT = 50

const VarietySchema = z.string().transform((value) => value.replace(/\s+/g, " ").trim()).pipe(z.string().min(1, "יש לבחור זן").max(60))

const FreshTankSchema = z.object({
  finishedWineId: z.string().min(1, "יש לבחור מכל"),
  liters: z.number().int("הכמות צריכה להיות מספר שלם").min(1, "הכמות צריכה להיות גדולה מאפס").max(MAX_LITERS, "הכמות גבוהה מדי"),
})

const MixedSchema = z.object({
  vintageId: z.string().min(1),
  count: z.number().int("מספר החביות צריך להיות שלם").min(1, "מספר החביות צריך להיות לפחות אחת").max(MAX_COUNT, "מספר החביות גבוה מדי"),
  barrelLiters: z
    .number()
    .int("גודל החבית צריך להיות מספר שלם")
    .min(MIN_BARREL_LITERS, `גודל החבית צריך להיות לפחות ${MIN_BARREL_LITERS} ליטר`)
    .max(MAX_BARREL_LITERS, `גודל החבית צריך להיות עד ${MAX_BARREL_LITERS} ליטר`)
    .default(BARREL_LITERS),
  parts: z
    .array(
      z.object({
        variety: VarietySchema,
        blockId: z.string().min(1).nullish(),
        liters: z.number().int("הכמות צריכה להיות מספר שלם").min(1, "הכמות של כל זן צריכה להיות גדולה מאפס").max(neededLitersOf(MAX_BARREL_LITERS), "הכמות גבוהה מחבית שלמה"),
      }),
    )
    .min(2, "חבית מעורבת כוללת לפחות שני זנים"),
})

const UpdateMixedSchema = MixedSchema.omit({ vintageId: true }).extend({ id: z.string().min(1) })

const AssignSchema = z
  .object({
    vintageId: z.string().min(1),
    barrelId: z.string().min(1, "יש לבחור חבית"),
    variety: VarietySchema.optional(),
    mixedId: z.string().min(1).optional(),
  })
  .refine((value) => (value.variety === undefined) !== (value.mixedId === undefined), "יש לבחור זן או חבית מעורבת")

type PartInput = { variety: string; blockId?: string | null; liters: number }

function checkParts(parts: PartInput[], barrelLiters: number): string | null {
  if (new Set(parts.map((part) => `${part.variety}\u0001${part.blockId ?? ""}`)).size !== parts.length) return "אותו זן וכרם מופיעים יותר מפעם אחת בחבית"
  const total = parts.reduce((sum, part) => sum + part.liters, 0)
  const needed = neededLitersOf(barrelLiters)
  if (total !== needed) return `סכום הליטרים בחבית צריך להיות ${needed}, כולל היין למילוי`
  return null
}

// A part tied to a vineyard must name a vineyard that grows the variety of the part.
async function checkVineyards(parts: PartInput[]): Promise<string | null> {
  const ids = Array.from(new Set(parts.flatMap((part) => (part.blockId ? [part.blockId] : []))))
  if (ids.length === 0) return null
  const blocks = await prisma.vineyardBlock.findMany({ where: { id: { in: ids } }, select: { id: true, variety: true } })
  const varietyOf = new Map(blocks.map((block) => [block.id, block.variety]))
  const wrong = parts.some((part) => part.blockId && varietyOf.get(part.blockId) !== part.variety)
  return wrong ? "הכרם שנבחר לא מגדל את הזן הזה" : null
}

function toPartData(parts: PartInput[]): { variety: string; blockId: string | null; liters: number }[] {
  return parts.map((part) => ({ variety: part.variety, blockId: part.blockId ?? null, liters: part.liters }))
}

function isDuplicate(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002"
}

// Liters taken out of one red tank to be bottled as fresh. Setting a tank again replaces its liters.
export async function setFreshTankAllocation(input: z.input<typeof FreshTankSchema>): Promise<Result<void>> {
  await requirePermission("HARVEST")
  const parsed = FreshTankSchema.safeParse(input)
  if (!parsed.success) return err({ code: "VALIDATION", message: parsed.error.errors[0].message })

  const { finishedWineId, liters } = parsed.data
  try {
    const tank = await prisma.finishedWine.findUnique({ where: { id: finishedWineId }, select: { wineType: true } })
    if (!tank) return err({ code: "NOT_FOUND", message: "המכל לא נמצא" })
    if (tank.wineType !== "RED") return err({ code: "VALIDATION", message: "אפשר להסיט לרענן רק יין אדום" })

    await prisma.freshTankAllocation.upsert({
      where: { finishedWineId },
      create: { finishedWineId, liters },
      update: { liters },
    })
    revalidatePath(PAGE)
    return ok(undefined)
  } catch {
    return err({ code: "SERVER_ERROR", message: "שגיאה בשמירת הרענן מהמכל" })
  }
}

export async function deleteFreshTankAllocation(finishedWineId: string): Promise<Result<void>> {
  await requirePermission("HARVEST")
  if (finishedWineId.length === 0) return err({ code: "VALIDATION", message: "הרשומה לא נמצאה" })

  try {
    await prisma.freshTankAllocation.deleteMany({ where: { finishedWineId } })
    revalidatePath(PAGE)
    return ok(undefined)
  } catch {
    return err({ code: "SERVER_ERROR", message: "שגיאה בהסרת הרענן מהמכל" })
  }
}

export async function createManualMixedBarrel(input: z.input<typeof MixedSchema>): Promise<Result<{ id: string }>> {
  await requirePermission("HARVEST")
  const parsed = MixedSchema.safeParse(input)
  if (!parsed.success) return err({ code: "VALIDATION", message: parsed.error.errors[0].message })
  const problem = checkParts(parsed.data.parts, parsed.data.barrelLiters) ?? (await checkVineyards(parsed.data.parts))
  if (problem) return err({ code: "VALIDATION", message: problem })

  try {
    const barrel = await prisma.manualMixedBarrel.create({
      data: { vintageId: parsed.data.vintageId, count: parsed.data.count, barrelLiters: parsed.data.barrelLiters, parts: { create: toPartData(parsed.data.parts) } },
    })
    revalidatePath(PAGE)
    return ok({ id: barrel.id })
  } catch {
    return err({ code: "SERVER_ERROR", message: "שגיאה בשמירת החבית המעורבת" })
  }
}

export async function updateManualMixedBarrel(input: z.input<typeof UpdateMixedSchema>): Promise<Result<void>> {
  await requirePermission("HARVEST")
  const parsed = UpdateMixedSchema.safeParse(input)
  if (!parsed.success) return err({ code: "VALIDATION", message: parsed.error.errors[0].message })
  const problem = checkParts(parsed.data.parts, parsed.data.barrelLiters) ?? (await checkVineyards(parsed.data.parts))
  if (problem) return err({ code: "VALIDATION", message: problem })

  const { id, count, barrelLiters, parts } = parsed.data
  try {
    await prisma.$transaction(async (tx) => {
      await tx.manualMixedBarrelPart.deleteMany({ where: { mixedId: id } })
      await tx.manualMixedBarrel.update({ where: { id }, data: { count, barrelLiters, parts: { create: toPartData(parts) } } })
    })
    revalidatePath(PAGE)
    return ok(undefined)
  } catch {
    return err({ code: "SERVER_ERROR", message: "שגיאה בעדכון החבית המעורבת" })
  }
}

export async function deleteManualMixedBarrel(id: string): Promise<Result<void>> {
  await requirePermission("HARVEST")
  if (id.length === 0) return err({ code: "VALIDATION", message: "החבית לא נמצאה" })

  try {
    await prisma.manualMixedBarrel.deleteMany({ where: { id } })
    revalidatePath(PAGE)
    return ok(undefined)
  } catch {
    return err({ code: "SERVER_ERROR", message: "שגיאה במחיקת החבית המעורבת" })
  }
}

// Picks a real barrel for a planned one: a pure barrel of a variety, or a barrel of a manual mix.
export async function assignPlannedBarrel(input: z.input<typeof AssignSchema>): Promise<Result<void>> {
  await requirePermission("HARVEST")
  const parsed = AssignSchema.safeParse(input)
  if (!parsed.success) return err({ code: "VALIDATION", message: parsed.error.errors[0].message })

  const { vintageId, barrelId, variety, mixedId } = parsed.data
  try {
    const barrel = await prisma.barrel.findUnique({ where: { id: barrelId }, select: { removedAt: true } })
    if (!barrel) return err({ code: "NOT_FOUND", message: "החבית לא נמצאה" })
    if (barrel.removedAt) return err({ code: "VALIDATION", message: "החבית הוצאה מהמלאי" })

    await prisma.plannedBarrelAssignment.create({ data: { vintageId, barrelId, variety, mixedId } })
    revalidatePath(PAGE)
    return ok(undefined)
  } catch (error) {
    if (isDuplicate(error)) return err({ code: "DUPLICATE", message: "החבית כבר משויכת בבציר הזה" })
    return err({ code: "SERVER_ERROR", message: "שגיאה בשיוך החבית" })
  }
}

export async function unassignPlannedBarrel(id: string): Promise<Result<void>> {
  await requirePermission("HARVEST")
  if (id.length === 0) return err({ code: "VALIDATION", message: "השיוך לא נמצא" })

  try {
    await prisma.plannedBarrelAssignment.deleteMany({ where: { id } })
    revalidatePath(PAGE)
    return ok(undefined)
  } catch {
    return err({ code: "SERVER_ERROR", message: "שגיאה בהסרת השיוך" })
  }
}
