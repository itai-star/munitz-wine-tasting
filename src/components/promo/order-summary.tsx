import { formatShekels } from "@/lib/promo"
import type { PricedOrder, Tier } from "@/lib/promo"

export function OrderSummary({ tier, priced }: { tier: Tier; priced: PricedOrder }) {
  if (priced.bottleCount === 0) return null
  const free = priced.lines.filter((line) => line.freeQuantity > 0)

  return (
    <section className="rounded-xl border border-stone-200 bg-white p-4" aria-live="polite">
      <dl className="space-y-1">
        <div className="flex justify-between text-stone-500">
          <dt>לפני ההטבה</dt>
          <dd>{formatShekels(priced.listTotal)}</dd>
        </div>
        <div className="flex justify-between text-emerald-700">
          <dt>{tier.freeBottles ? "בקבוקים במתנה" : `הנחה ${tier.discountPercent}%`}</dt>
          <dd>{formatShekels(priced.discount)}-</dd>
        </div>
        <div className="flex justify-between text-xl font-bold text-stone-800 pt-1">
          <dt>לתשלום</dt>
          <dd>{formatShekels(priced.total)}</dd>
        </div>
      </dl>
      {free.length > 0 && (
        <p className="mt-3 text-sm text-stone-600">
          במתנה, הבקבוקים הזולים בבחירה: {free.map((line) => `${line.name} (${line.freeQuantity})`).join(", ")}
        </p>
      )}
    </section>
  )
}
