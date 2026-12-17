import { prisma } from "@/lib/prisma"
import type { Promo, Tier, TierStock } from "@/lib/promo"

// The part of the client that both it and a transaction offer.
export type PromoDb = Pick<typeof prisma, "promoOrder" | "$executeRaw">

// Counted from the orders themselves, so deleting an order puts its unit back.
async function unitsLeft(db: PromoDb, promo: Promo, tier: Tier, stock: NonNullable<Tier["stock"]>): Promise<number> {
  const ordered = await db.promoOrder.count({ where: { promoCode: promo.code, tier: tier.id } })
  return Math.max(0, stock.total - stock.takenBefore - ordered)
}

export async function loadStock(promo: Promo): Promise<TierStock[]> {
  const limited = promo.tiers.flatMap((tier) => (tier.stock ? [{ tier, stock: tier.stock }] : []))
  return Promise.all(
    limited.map(async ({ tier, stock }) => ({ tierId: tier.id, total: stock.total, left: await unitsLeft(prisma, promo, tier, stock) })),
  )
}

// Must run in the transaction that saves the order. False means the offer ran out.
export async function reserveUnit(tx: PromoDb, promo: Promo, tier: Tier): Promise<boolean> {
  if (!tier.stock) return true
  // Orders for a limited offer are taken one at a time, so the last unit is not sold twice.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`${promo.code}:${tier.id}`}))`
  return (await unitsLeft(tx, promo, tier, tier.stock)) > 0
}
