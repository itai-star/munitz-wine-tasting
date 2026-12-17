import { prisma } from "@/lib/prisma"

export async function loadPromoOrders(promoCodes: string[]) {
  return prisma.promoOrder.findMany({
    where: { promoCode: { in: promoCodes } },
    include: { items: { orderBy: [{ unitPrice: "asc" }, { wineName: "asc" }] } },
    orderBy: { number: "desc" },
  })
}

export type PromoOrderRow = Awaited<ReturnType<typeof loadPromoOrders>>[number]

export type WineTotal = { wineName: string; quantity: number; freeQuantity: number }

export type FiguresOrder = Pick<PromoOrderRow, "promoCode" | "tier" | "bottleCount" | "total">

type ItemsOrder = { items: WineTotal[] }

// Figures only: the summary page is open to people who may not see who ordered.
export async function loadPromoSummary(promoCodes: string[]) {
  return prisma.promoOrder.findMany({
    where: { promoCode: { in: promoCodes } },
    select: {
      promoCode: true,
      tier: true,
      bottleCount: true,
      total: true,
      items: { select: { wineName: true, quantity: true, freeQuantity: true } },
    },
  })
}

// How many bottles of each wine all the orders together ask for.
export function totalByWine(orders: ItemsOrder[]): WineTotal[] {
  const totals = new Map<string, WineTotal>()
  for (const { wineName, quantity, freeQuantity } of orders.flatMap((order) => order.items)) {
    const total = totals.get(wineName) ?? { wineName, quantity: 0, freeQuantity: 0 }
    totals.set(wineName, { wineName, quantity: total.quantity + quantity, freeQuantity: total.freeQuantity + freeQuantity })
  }
  return [...totals.values()].sort((a, b) => b.quantity - a.quantity)
}
