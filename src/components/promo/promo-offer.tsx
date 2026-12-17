import type { Metadata } from "next"
import Image from "next/image"
import { PromoOrderForm } from "@/components/promo/promo-order-form"
import { prisma } from "@/lib/prisma"
import type { Promo } from "@/lib/promo"
import { loadStock } from "@/server/promo-stock"

export function promoMetadata(promo: Promo): Metadata {
  const title = `${promo.headline} | יקב מוניץ`
  const description = "מבצע סוף השנה של יקב מוניץ, עד 31 בדצמבר. בוחרים שישיות ומרכיבים אותן מהיינות שלנו."
  return { title, description, openGraph: { title, description } }
}

async function loadOffer(promo: Promo) {
  const isOpen = Date.now() <= promo.endsAt.getTime()
  if (!isOpen) return { isOpen, wines: [], stock: [] }
  const [wines, stock] = await Promise.all([
    prisma.promoWine.findMany({
      where: { isActive: true },
      orderBy: { position: "asc" },
      select: { id: true, name: true, color: true, price: true, description: true, imageUrl: true },
    }),
    loadStock(promo),
  ])
  return { isOpen, wines, stock }
}

export async function PromoOffer({ promo }: { promo: Promo }) {
  const { isOpen, wines, stock } = await loadOffer(promo)

  return (
    <main className="flex-1 w-full">
      <header className="bg-wine text-white text-center px-6 py-8">
        <Image src="/logo.png" alt="יקב מוניץ" width={120} height={52} className="brightness-0 invert mx-auto mb-4" priority />
        <h1 className="text-2xl md:text-3xl font-bold">{promo.headline}</h1>
        <p className="mt-2 text-white/80">עד 31 בדצמבר</p>
      </header>

      <div className="max-w-xl mx-auto px-4 py-6">
        {isOpen ? (
          <PromoOrderForm promoCode={promo.code} wines={wines} stock={stock} />
        ) : (
          <p className="bg-white rounded-xl border border-stone-200 p-6 text-center">המבצע הסתיים. תודה לכל מי שהזמין.</p>
        )}
      </div>
    </main>
  )
}
