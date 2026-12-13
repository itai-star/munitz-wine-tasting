import { redirect } from "next/navigation"
import { PromoTotals } from "@/components/promo/promo-totals"
import { canUse } from "@/lib/permissions"
import { getCurrentUser } from "@/server/auth/session"
import { loadPromoSummary, totalByWine } from "@/server/promo-data"

export const dynamic = "force-dynamic"

export default async function PromoSummaryPage() {
  const user = await getCurrentUser()
  if (!user || !canUse(user, "INVENTORY")) redirect("/admin/more")

  const orders = await loadPromoSummary()

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-stone-800">סיכום מכירות המבצע</h1>
      <PromoTotals orders={orders} totals={totalByWine(orders)} />
    </div>
  )
}
