import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { PromoOffer, promoMetadata } from "@/components/promo/promo-offer"
import { findPromo } from "@/lib/promo"

export const dynamic = "force-dynamic"

type Props = { params: Promise<{ code: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const promo = findPromo((await params).code)
  return promo ? promoMetadata(promo) : {}
}

export default async function PromoByCodePage({ params }: Props) {
  const promo = findPromo((await params).code)
  if (!promo) notFound()
  return <PromoOffer promo={promo} />
}
