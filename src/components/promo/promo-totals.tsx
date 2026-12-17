import { findPromo, findTier, formatShekels, PROMOS } from "@/lib/promo"
import type { Promo } from "@/lib/promo"
import type { FiguresOrder, WineTotal } from "@/server/promo-data"

const cardClass = "rounded-xl border border-stone-200 bg-white p-4"

function sumTotal(orders: FiguresOrder[]): number {
  return orders.reduce((sum, order) => sum + order.total, 0)
}

// One figure per kind of gift the shown promos hand out.
function giftFigures(orders: FiguresOrder[], promos: Promo[]): { label: string; value: string }[] {
  const counters = promos.flatMap((promo) => promo.tiers.flatMap((tier) => tier.giftCounter ?? []))
  return [...new Set(counters)].map((label) => ({
    label,
    value: String(orders.filter((order) => findTier(findPromo(order.promoCode), order.tier)?.giftCounter === label).length),
  }))
}

function TierSales({ promo, orders }: { promo: Promo; orders: FiguresOrder[] }) {
  const ofPromo = orders.filter((order) => order.promoCode === promo.code)
  return (
    <div className={cardClass}>
      <h2 className="font-bold text-stone-800">{promo.name}</h2>
      <p className="text-xs text-stone-500 mb-2">
        <span dir="ltr">{promo.code}</span> · הזמנות: {ofPromo.length} · {formatShekels(sumTotal(ofPromo))}
      </p>
      <ul>
        {promo.tiers.map((tier) => {
          const ofTier = ofPromo.filter((order) => order.tier === tier.id)
          return (
            <li key={tier.id} className="flex justify-between gap-3 border-b border-stone-100 py-1">
              <span className="flex-1">{tier.title}</span>
              <span className="tabular-nums">הזמנות: {ofTier.length}</span>
              <span className="w-24 text-left font-bold tabular-nums">{formatShekels(sumTotal(ofTier))}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

type Props = { orders: FiguresOrder[]; totals: WineTotal[]; codes: string[] }

export function PromoTotals({ orders, totals, codes }: Props) {
  const promos = PROMOS.filter((promo) => codes.includes(promo.code))
  const figures = [
    { label: "הזמנות", value: String(orders.length) },
    { label: "בקבוקים", value: String(orders.reduce((sum, order) => sum + order.bottleCount, 0)) },
    { label: "סכום", value: formatShekels(sumTotal(orders)) },
    ...giftFigures(orders, promos),
  ]

  return (
    <section className="space-y-3">
      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {figures.map((figure) => (
          <div key={figure.label} className={cardClass}>
            <dt className="text-sm text-stone-500">{figure.label}</dt>
            <dd className="text-2xl font-bold text-stone-800">{figure.value}</dd>
          </div>
        ))}
      </dl>
      {promos.map((promo) => (
        <TierSales key={promo.code} promo={promo} orders={orders} />
      ))}
      {totals.length > 0 && (
        <div className={cardClass}>
          <h2 className="font-bold text-stone-800 mb-2">בקבוקים לפי יין</h2>
          <ul className="grid sm:grid-cols-2 gap-x-8">
            {totals.map((total) => (
              <li key={total.wineName} className="flex justify-between gap-3 border-b border-stone-100 py-1">
                <span className="flex-1">{total.wineName}</span>
                {total.freeQuantity > 0 && <span className="text-sm text-stone-500">{total.freeQuantity} במתנה</span>}
                <span className="font-bold tabular-nums">{total.quantity}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
