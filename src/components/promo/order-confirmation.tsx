import { formatShekels } from "@/lib/promo"
import type { PlacedOrder } from "@/server/actions/promo-order-actions"

export function OrderConfirmation({ order }: { order: PlacedOrder }) {
  return (
    <section role="status" className="rounded-xl border border-stone-200 bg-white p-6 text-center space-y-2">
      <h2 className="text-xl font-bold text-stone-800">תודה, ההזמנה נקלטה</h2>
      <p>מספר הזמנה {order.number}, לתשלום {formatShekels(order.total)}</p>
      <p className="text-stone-600">
        {order.emailSent ? "שלחנו אליכם אישור במייל." : "ניצור איתכם קשר לאישור ההזמנה."}
      </p>
      <p className="pt-2">לחיי יין ישראלי🍷</p>
    </section>
  )
}
