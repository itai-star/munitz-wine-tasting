import { redirect } from "next/navigation"
import { PromoFilter } from "@/components/promo/promo-filter"
import { PromoOrdersList } from "@/components/promo/promo-orders-list"
import { PromoTotals } from "@/components/promo/promo-totals"
import { PromoWinesEditor } from "@/components/promo/promo-wines-editor"
import { prisma } from "@/lib/prisma"
import { promoAddress, PROMOS, selectedCodes } from "@/lib/promo"
import { getCurrentUser } from "@/server/auth/session"
import { loadPromoOrders, totalByWine } from "@/server/promo-data"

export const dynamic = "force-dynamic"

type Props = { searchParams: Promise<{ promo?: string | string[] }> }

export default async function PromoAdminPage({ searchParams }: Props) {
  const user = await getCurrentUser()
  if (!user || user.role !== "ADMIN") redirect("/admin/more")

  const codes = selectedCodes((await searchParams).promo)
  const [orders, wines] = await Promise.all([loadPromoOrders(codes), prisma.promoWine.findMany({ orderBy: { position: "asc" } })])
  const exportHref = `/api/promo/export?${new URLSearchParams(codes.map((code) => ["promo", code]))}`

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <h1 className="text-2xl font-bold text-stone-800">ריכוז הזמנות מבצעים</h1>
        <ul className="text-sm text-stone-500">
          {PROMOS.map((promo) => (
            <li key={promo.code}>
              {promo.name}:{" "}
              <a href={`https://${promoAddress(promo)}`} target="_blank" rel="noreferrer" className="text-wine underline" dir="ltr">
                {promoAddress(promo)}
              </a>
            </li>
          ))}
        </ul>
        <PromoFilter selected={codes} />
      </div>
      <PromoTotals orders={orders} totals={totalByWine(orders)} codes={codes} />
      <PromoOrdersList orders={orders} exportHref={exportHref} />
      <PromoWinesEditor wines={wines} />
    </div>
  )
}
