"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { IMAGE_URL_PREFIX, PROMO_PATH, WINE_COLORS } from "@/lib/promo"
import { requireAdmin } from "@/server/auth/guards"
import { sendPromoConfirmation } from "@/server/promo-mail"
import { err, ok } from "@/types"
import type { Result } from "@/types"

const WineSchema = z.object({
  id: z.string().min(1).nullable(),
  name: z.string().trim().min(1, "שם היין נדרש").max(80),
  color: z.enum(WINE_COLORS),
  price: z.number({ invalid_type_error: "מחיר נדרש" }).int("מחיר בשקלים שלמים").positive("המחיר חייב להיות גדול מאפס"),
  isActive: z.boolean(),
  description: z.string().trim().max(200, "התיאור ארוך מדי"),
  imageUrl: z.union([z.literal(""), z.string().trim().url().startsWith(IMAGE_URL_PREFIX, "התמונה חייבת להיות מאתר היקב")]),
})

const IdSchema = z.string().min(1)

function refresh(): void {
  revalidatePath("/admin/promo")
  revalidatePath(PROMO_PATH)
}

async function run(action: () => Promise<unknown>): Promise<Result<void>> {
  try {
    await action()
    refresh()
    return ok(undefined)
  } catch (error) {
    console.error("promo admin action failed", error)
    return err({ code: "SERVER_ERROR", message: "הפעולה נכשלה, נסו שוב" })
  }
}

export async function savePromoWine(input: z.infer<typeof WineSchema>): Promise<Result<void>> {
  await requireAdmin()
  const parsed = WineSchema.safeParse(input)
  if (!parsed.success) return err({ code: "VALIDATION", message: parsed.error.errors[0].message })
  const { id, description, imageUrl, ...fields } = parsed.data
  const data = { ...fields, description: description || null, imageUrl: imageUrl || null }

  return run(async () => {
    if (id) return prisma.promoWine.update({ where: { id }, data })
    const last = await prisma.promoWine.aggregate({ _max: { position: true } })
    return prisma.promoWine.create({ data: { ...data, position: (last._max.position ?? 0) + 1 } })
  })
}

export async function deletePromoWine(id: string): Promise<Result<void>> {
  await requireAdmin()
  return run(() => prisma.promoWine.delete({ where: { id: IdSchema.parse(id) } }))
}

export async function setPromoOrderHandled(id: string, isHandled: boolean): Promise<Result<void>> {
  await requireAdmin()
  return run(() => prisma.promoOrder.update({ where: { id: IdSchema.parse(id) }, data: { isHandled: z.boolean().parse(isHandled) } }))
}

export async function deletePromoOrder(id: string): Promise<Result<void>> {
  await requireAdmin()
  return run(() => prisma.promoOrder.delete({ where: { id: IdSchema.parse(id) } }))
}

export async function resendPromoConfirmation(id: string): Promise<Result<void>> {
  await requireAdmin()
  const order = await prisma.promoOrder.findUnique({ where: { id: IdSchema.parse(id) }, include: { items: true } })
  if (!order) return err({ code: "NOT_FOUND", message: "ההזמנה לא נמצאה" })
  if (!(await sendPromoConfirmation(order))) return err({ code: "SERVER_ERROR", message: "המייל לא נשלח" })
  return run(() => prisma.promoOrder.update({ where: { id: order.id }, data: { emailSent: true } }))
}
