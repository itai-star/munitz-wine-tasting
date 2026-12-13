import { redirect } from "next/navigation"
import { PromoOrdersList } from "@/components/promo/promo-orders-list"
import { PromoTotals } from "@/components/promo/promo-totals"
import { PromoWinesEditor } from "@/components/promo/promo-wines-editor"
import { prisma } from "@/lib/prisma"
import { PROMO_HOST, PROMO_PATH } from "@/lib/promo"
import { getCurrentUser } from "@/server/auth/session"
import { loadPromoOrders, totalByWine } from "@/server/promo-data"

export const dynamic = "force-dynamic"

export default async function PromoAdminPage() {
  const user = await getCurrentUser()
  if (!user || user.role !== "ADMIN") redirect("/admin/more")

  const [orders, wines] = await Promise.all([loadPromoOrders(), prisma.promoWine.findMany({ orderBy: { position: "asc" } })])

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-stone-800">מבצע שישיות</h1>
        <p className="text-sm text-stone-500 mt-1">
          העמוד ללקוחות:{" "}
          <a href={`https://${PROMO_HOST}${PROMO_PATH}`} target="_blank" rel="noreferrer" className="text-wine underline" dir="ltr">
            {PROMO_HOST}
          </a>
        </p>
      </div>
      <PromoTotals orders={orders} totals={totalByWine(orders)} />
      <PromoOrdersList orders={orders} />
      <PromoWinesEditor wines={wines} />
    </div>
  )
}
