import { redirect } from "next/navigation"
import { PromoFilter } from "@/components/promo/promo-filter"
import { PromoTotals } from "@/components/promo/promo-totals"
import { canUse } from "@/lib/permissions"
import { selectedCodes } from "@/lib/promo"
import { getCurrentUser } from "@/server/auth/session"
import { loadPromoSummary, totalByWine } from "@/server/promo-data"

export const dynamic = "force-dynamic"

type Props = { searchParams: Promise<{ promo?: string | string[] }> }

export default async function PromoSummaryPage({ searchParams }: Props) {
  const user = await getCurrentUser()
  if (!user || !canUse(user, "INVENTORY")) redirect("/admin/more")

  const codes = selectedCodes((await searchParams).promo)
  const orders = await loadPromoSummary(codes)

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-stone-800">סיכום מכירות מבצע</h1>
      <PromoFilter selected={codes} />
      <PromoTotals orders={orders} totals={totalByWine(orders)} codes={codes} />
    </div>
  )
}
