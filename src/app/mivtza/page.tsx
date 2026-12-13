import type { Metadata } from "next"
import Image from "next/image"
import { PromoOrderForm } from "@/components/promo/promo-order-form"
import { prisma } from "@/lib/prisma"
import { PROMO_END } from "@/lib/promo"

export const dynamic = "force-dynamic"

const TITLE = "שלוש שישיות, והרביעית עלינו | יקב מוניץ"
const DESCRIPTION = "מבצע סוף השנה של יקב מוניץ, עד 31 בדצמבר. בוחרים שישיות ומרכיבים אותן מהיינות שלנו."

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION },
}

async function loadOffer() {
  const isOpen = Date.now() <= PROMO_END.getTime()
  if (!isOpen) return { isOpen, wines: [] }
  const wines = await prisma.promoWine.findMany({
    where: { isActive: true },
    orderBy: { position: "asc" },
    select: { id: true, name: true, color: true, price: true, description: true, imageUrl: true },
  })
  return { isOpen, wines }
}

export default async function PromoPage() {
  const { isOpen, wines } = await loadOffer()

  return (
    <main className="flex-1 w-full">
      <header className="bg-wine text-white text-center px-6 py-8">
        <Image src="/logo.png" alt="יקב מוניץ" width={120} height={52} className="brightness-0 invert mx-auto mb-4" priority />
        <h1 className="text-2xl md:text-3xl font-bold">שלוש שישיות, והרביעית עלינו</h1>
        <p className="mt-2 text-white/80">עד 31 בדצמבר</p>
      </header>

      <div className="max-w-xl mx-auto px-4 py-6">
        {isOpen ? (
          <PromoOrderForm wines={wines} />
        ) : (
          <p className="bg-white rounded-xl border border-stone-200 p-6 text-center">המבצע הסתיים. תודה לכל מי שהזמין.</p>
        )}
      </div>
    </main>
  )
}
