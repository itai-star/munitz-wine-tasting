"use server"

import { prisma } from "@/lib/prisma"
import { findTier, OrderSchema, priceOrder, PROMO_END } from "@/lib/promo"
import type { Customer, OrderInput, PricedOrder, Tier } from "@/lib/promo"
import { sendPromoConfirmation } from "@/server/promo-mail"
import { err, ok } from "@/types"
import type { Result } from "@/types"

const HOUR_MS = 60 * 60 * 1000
// Caps on an open form: it writes to the database and sends mail to whatever address was typed.
const MAX_ORDERS_PER_HOUR = 60
const MAX_ORDERS_PER_EMAIL_PER_HOUR = 3

export type PlacedOrder = { number: number; total: number; emailSent: boolean }

function invalid(message: string): Result<never> {
  return err({ code: "VALIDATION", message })
}

async function isFlooded(email: string): Promise<boolean> {
  const since = new Date(Date.now() - HOUR_MS)
  const [all, sameEmail] = await Promise.all([
    prisma.promoOrder.count({ where: { createdAt: { gte: since } } }),
    prisma.promoOrder.count({ where: { createdAt: { gte: since }, email } }),
  ])
  return all >= MAX_ORDERS_PER_HOUR || sameEmail >= MAX_ORDERS_PER_EMAIL_PER_HOUR
}

// Prices always come from the database; what the browser sends is only which wines and how many.
async function priceFromDatabase(tier: Tier, quantities: OrderInput["quantities"]): Promise<PricedOrder | null> {
  const requested = new Map(quantities.map((item) => [item.wineId, item.quantity]))
  const wines = await prisma.promoWine.findMany({
    where: { isActive: true, id: { in: [...requested.keys()] } },
    orderBy: { position: "asc" },
  })
  if (wines.length !== quantities.length) return null

  return priceOrder(
    tier,
    wines.map((wine) => ({ wineId: wine.id, name: wine.name, unitPrice: wine.price, quantity: requested.get(wine.id) ?? 0 })),
  )
}

async function saveOrder(customer: Customer, tier: Tier, priced: PricedOrder): Promise<PlacedOrder> {
  const order = await prisma.promoOrder.create({
    data: {
      ...customer,
      notes: customer.notes || null,
      tier: tier.id,
      bottleCount: priced.bottleCount,
      listTotal: priced.listTotal,
      discount: priced.discount,
      total: priced.total,
      items: {
        create: priced.lines.map((line) => ({
          wineName: line.name,
          unitPrice: line.unitPrice,
          quantity: line.quantity,
          freeQuantity: line.freeQuantity,
        })),
      },
    },
    include: { items: true },
  })

  const emailSent = await sendPromoConfirmation(order)
  if (emailSent) await prisma.promoOrder.update({ where: { id: order.id }, data: { emailSent: true } })
  return { number: order.number, total: order.total, emailSent }
}

export async function submitPromoOrder(input: OrderInput): Promise<Result<PlacedOrder>> {
  const parsed = OrderSchema.safeParse(input)
  if (!parsed.success) return invalid(parsed.error.errors[0].message)
  const { tierId, quantities, expectedTotal, customer, website } = parsed.data

  if (Date.now() > PROMO_END.getTime()) return invalid("המבצע הסתיים")
  const tier = findTier(tierId)
  if (!tier || website) return invalid("ההזמנה לא נקלטה")

  try {
    if (await isFlooded(customer.email)) return invalid("התקבלו יותר מדי הזמנות, נסו שוב בעוד שעה")
    const priced = await priceFromDatabase(tier, quantities)
    if (!priced || priced.total !== expectedTotal) return invalid("רשימת היינות או המחירים התעדכנו, רעננו את העמוד")
    if (priced.bottleCount !== tier.bottles) return invalid(`צריך לבחור בדיוק ${tier.bottles} בקבוקים`)
    return ok(await saveOrder(customer, tier, priced))
  } catch (error) {
    console.error("submitPromoOrder failed", { tierId, lines: quantities.length, error })
    return err({ code: "SERVER_ERROR", message: "ההזמנה לא נשמרה, נסו שוב" })
  }
}
