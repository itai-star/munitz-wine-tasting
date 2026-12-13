import { formatShekels, TIERS } from "@/lib/promo"
import type { FiguresOrder, WineTotal } from "@/server/promo-data"

const cardClass = "rounded-xl border border-stone-200 bg-white p-4"

function sumTotal(orders: FiguresOrder[]): number {
  return orders.reduce((sum, order) => sum + order.total, 0)
}

export function PromoTotals({ orders, totals }: { orders: FiguresOrder[]; totals: WineTotal[] }) {
  const figures = [
    { label: "הזמנות", value: String(orders.length) },
    { label: "בקבוקים", value: String(orders.reduce((sum, order) => sum + order.bottleCount, 0)) },
    { label: "סכום", value: formatShekels(sumTotal(orders)) },
    { label: "מקררים", value: String(orders.filter((order) => order.tier === 3).length) },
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
      <div className={cardClass}>
        <h2 className="font-bold text-stone-800 mb-2">מכירות לפי מדרגה</h2>
        <ul>
          {TIERS.map((tier) => {
            const ofTier = orders.filter((order) => order.tier === tier.id)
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
