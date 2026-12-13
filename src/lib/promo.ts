import { z } from "zod"

export const PROMO_PATH = "/mivtza"
// The address given to customers. Whatever is asked of it, only the offer page is served.
export const PROMO_HOST = "mivtza.munitz.app"
// The last moment an order is accepted, Israel winter time.
export const PROMO_END = new Date("2026-12-31T23:59:59+02:00")

export const WINE_COLORS = ["אדום", "לבן", "רוזה"] as const
export const IMAGE_URL_PREFIX = "https://munitz-winery.co.il/wp-content/uploads/"

export type TierId = 1 | 2 | 3

export type Tier = {
  id: TierId
  title: string
  perk: string
  // A gift on top of the perk; the tier that has one is shown as the main offer.
  bonus?: string
  bottles: number
  discountPercent: number
  freeBottles: number
}

// The largest tier comes first on purpose: it is the offer, the others are the alternatives.
export const TIERS: Tier[] = [
  { id: 3, title: "שלוש שישיות", perk: "השישייה הרביעית עלינו", bonus: "ובנוסף מקרר יין ממותג לבקבוק אחד", bottles: 24, discountPercent: 0, freeBottles: 6 },
  { id: 2, title: "שתי שישיות", perk: "15% הנחה", bottles: 12, discountPercent: 15, freeBottles: 0 },
  { id: 1, title: "שישייה אחת", perk: "10% הנחה", bottles: 6, discountPercent: 10, freeBottles: 0 },
]

export function findTier(id: number): Tier | undefined {
  return TIERS.find((tier) => tier.id === id)
}

export type PromoLine = { wineId: string; name: string; unitPrice: number; quantity: number }

export type PricedLine = PromoLine & { freeQuantity: number }

export type PricedOrder = {
  lines: PricedLine[]
  bottleCount: number
  listTotal: number
  discount: number
  total: number
}

// In the large tier the gift is the cheapest bottles of the whole order, whichever wines they are.
export function priceOrder(tier: Tier, lines: PromoLine[]): PricedOrder {
  let remainingFree = tier.freeBottles
  const freeByWine = new Map<string, number>()
  for (const line of [...lines].sort((a, b) => a.unitPrice - b.unitPrice)) {
    const free = Math.min(line.quantity, remainingFree)
    freeByWine.set(line.wineId, free)
    remainingFree -= free
  }

  const priced = lines.filter((line) => line.quantity > 0).map((line) => ({ ...line, freeQuantity: freeByWine.get(line.wineId) ?? 0 }))
  const bottleCount = priced.reduce((sum, line) => sum + line.quantity, 0)
  const listTotal = priced.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0)
  const freeValue = priced.reduce((sum, line) => sum + line.freeQuantity * line.unitPrice, 0)
  const discount = freeValue + Math.round((listTotal * tier.discountPercent) / 100)

  return { lines: priced, bottleCount, listTotal, discount, total: listTotal - discount }
}

export function formatShekels(amount: number): string {
  return `${amount.toLocaleString("he-IL")} ₪`
}

export const CustomerSchema = z.object({
  fullName: z.string().trim().regex(/\S+\s+\S+/, "נא להזין שם פרטי ושם משפחה").max(80, "השם ארוך מדי"),
  email: z.string().trim().email("כתובת המייל אינה תקינה").max(120, "כתובת המייל ארוכה מדי"),
  phone: z
    .string()
    .trim()
    .max(20, "מספר הטלפון ארוך מדי")
    .regex(/^\+?[\d\s-]+$/, "מספר הטלפון אינו תקין")
    .refine((value) => value.replace(/\D/g, "").length >= 9, "מספר הטלפון קצר מדי"),
  address: z.string().trim().min(5, "נא להזין כתובת מלאה").max(160, "הכתובת ארוכה מדי"),
  notes: z.string().trim().max(500, "ההערה ארוכה מדי"),
})

export type Customer = z.infer<typeof CustomerSchema>

export const OrderSchema = z.object({
  tierId: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  quantities: z.array(z.object({ wineId: z.string().min(1), quantity: z.number().int().min(1).max(24) })).min(1).max(60),
  expectedTotal: z.number().int().min(0),
  customer: CustomerSchema,
  // A field people never see; only automated form fillers put something in it.
  website: z.string(),
})

export type OrderInput = z.infer<typeof OrderSchema>
