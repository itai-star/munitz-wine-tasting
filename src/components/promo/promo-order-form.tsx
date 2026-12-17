"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { CustomerFields } from "@/components/promo/customer-fields"
import { OrderConfirmation } from "@/components/promo/order-confirmation"
import { OrderSummary } from "@/components/promo/order-summary"
import { TierPicker } from "@/components/promo/tier-picker"
import { WinePicker } from "@/components/promo/wine-picker"
import type { PromoWineOption } from "@/components/promo/wine-row"
import { DEFAULT_PROMO, findPromo, findTier, priceOrder } from "@/lib/promo"
import type { Customer, TierId, TierStock } from "@/lib/promo"
import { submitPromoOrder } from "@/server/actions/promo-order-actions"
import type { PlacedOrder } from "@/server/actions/promo-order-actions"

type Props = { promoCode: string; wines: PromoWineOption[]; stock: TierStock[] }

export function PromoOrderForm({ promoCode, wines, stock }: Props) {
  const router = useRouter()
  const promo = findPromo(promoCode) ?? DEFAULT_PROMO
  const [chosenId, setTierId] = useState<TierId>(promo.tiers[0].id)
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [placed, setPlaced] = useState<PlacedOrder | null>(null)
  const [error, setError] = useState("")

  const isSoldOut = (id: TierId) => stock.some((item) => item.tierId === id && item.left === 0)
  // A sold-out offer cannot stay selected, also when it ran out while the page was open.
  const tierId = isSoldOut(chosenId) ? (promo.tiers.find((item) => !isSoldOut(item.id))?.id ?? chosenId) : chosenId
  const tier = findTier(promo, tierId)!
  const priced = priceOrder(
    tier,
    wines.map((wine) => ({ wineId: wine.id, name: wine.name, unitPrice: wine.price, quantity: quantities[wine.id] ?? 0 })),
  )
  const missing = tier.bottles - priced.bottleCount

  async function submit(customer: Customer, website: string): Promise<void> {
    setError("")
    if (missing !== 0) {
      setError(missing > 0 ? `חסרים עוד ${missing} בקבוקים` : `יש ${-missing} בקבוקים יותר מדי`)
      return
    }
    const result = await submitPromoOrder({
      promoCode: promo.code,
      tierId,
      quantities: priced.lines.map((line) => ({ wineId: line.wineId, quantity: line.quantity })),
      expectedTotal: priced.total,
      customer,
      website,
    }).catch(() => null)

    if (!result) setError("אין חיבור לשרת, נסו שוב")
    else if (!result.success) setError(result.error.message)
    else setPlaced(result.data)
    // Brings the counter up to date after a refusal.
    if (result && !result.success) router.refresh()
  }

  if (placed) return <OrderConfirmation order={placed} />

  return (
    <div className="space-y-8">
      <TierPicker tiers={promo.tiers} stock={stock} selected={tierId} onSelect={setTierId} />
      <WinePicker
        wines={wines}
        quantities={quantities}
        missing={missing}
        onChange={(wineId, quantity) => setQuantities((current) => ({ ...current, [wineId]: quantity }))}
      />
      <OrderSummary tier={tier} priced={priced} />
      <CustomerFields error={error} onSubmit={submit} />
    </div>
  )
}
