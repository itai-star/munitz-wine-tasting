"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { errorClass } from "@/components/auth/auth-form-styles"
import { findPromo, findTier, formatShekels } from "@/lib/promo"
import { deletePromoOrder, resendPromoConfirmation, setPromoOrderHandled } from "@/server/actions/promo-admin-actions"
import type { PromoOrderRow } from "@/server/promo-data"
import type { Result } from "@/types"

const linkClass = "text-sm text-wine underline disabled:opacity-40"

export function PromoOrdersList({ orders, exportHref }: { orders: PromoOrderRow[]; exportHref: string }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState("")

  function run(action: () => Promise<Result<void>>): void {
    setError("")
    startTransition(async () => {
      const result = await action()
      if (!result.success) setError(result.error.message)
      router.refresh()
    })
  }

  return (
    <section className="space-y-3">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-bold text-stone-800">הזמנות</h2>
        <a href={exportHref} className="rounded-lg bg-wine text-white text-sm px-4 py-2">ייצוא לאקסל</a>
      </div>
      {error && <p role="alert" className={errorClass}>{error}</p>}
      {orders.length === 0 && <p className="text-stone-500">אין עדיין הזמנות במבצעים שנבחרו.</p>}
      {orders.map((order) => (
        <article
          key={order.id}
          className={`rounded-xl border border-stone-200 p-4 space-y-2 ${order.isHandled ? "bg-stone-100" : "bg-white"}`}
        >
          <div className="flex flex-wrap justify-between gap-2">
            <h3 className="font-bold text-stone-800">{order.number}. {order.fullName}</h3>
            <span className="font-bold">{findTier(findPromo(order.promoCode), order.tier)?.title} · {formatShekels(order.total)}</span>
          </div>
          <p className="text-xs text-stone-500">
            {findPromo(order.promoCode)?.name} · <span dir="ltr">{order.promoCode}</span>
          </p>
          <p className="text-sm text-stone-600 break-words">
            <a href={`tel:${order.phone}`} dir="ltr" className="underline">{order.phone}</a> · {order.email} · {order.address}
          </p>
          {order.notes && <p className="text-sm text-stone-600">הערה: {order.notes}</p>}
          <p className="text-sm">
            {order.items
              .map((item) => `${item.wineName}: ${item.quantity}${item.freeQuantity ? ` (${item.freeQuantity} במתנה)` : ""}`)
              .join(" · ")}
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-wine"
                checked={order.isHandled}
                disabled={isPending}
                onChange={(event) => run(() => setPromoOrderHandled(order.id, event.target.checked))}
              />
              טופל
            </label>
            {!order.emailSent && (
              <button type="button" className={linkClass} disabled={isPending} onClick={() => run(() => resendPromoConfirmation(order.id))}>
                מייל אישור לא נשלח - לשלוח שוב
              </button>
            )}
            <button
              type="button"
              className={`${linkClass} ms-auto`}
              disabled={isPending}
              onClick={() => confirm(`למחוק את ההזמנה של ${order.fullName}?`) && run(() => deletePromoOrder(order.id))}
            >
              מחיקה
            </button>
          </div>
        </article>
      ))}
    </section>
  )
}
