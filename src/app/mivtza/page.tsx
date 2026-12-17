import type { Metadata } from "next"
import { PromoOffer, promoMetadata } from "@/components/promo/promo-offer"
import { DEFAULT_PROMO } from "@/lib/promo"

export const dynamic = "force-dynamic"

export const metadata: Metadata = promoMetadata(DEFAULT_PROMO)

export default function PromoPage() {
  return <PromoOffer promo={DEFAULT_PROMO} />
}
