"use client"

import { useState } from "react"
import { PromoWineForm } from "@/components/promo/promo-wine-form"
import type { PromoWineRecord } from "@/components/promo/promo-wine-form"
import { formatShekels } from "@/lib/promo"

export function PromoWinesEditor({ wines }: { wines: PromoWineRecord[] }) {
  const [editing, setEditing] = useState<string | "new" | null>(null)

  return (
    <section className="space-y-3">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-bold text-stone-800">היינות במבצע</h2>
        <button type="button" className="rounded-lg bg-wine text-white text-sm px-4 py-2" onClick={() => setEditing("new")}>
          + יין חדש
        </button>
      </div>
      {editing === "new" && <PromoWineForm wine={null} onDone={() => setEditing(null)} />}
      <ul className="rounded-xl border border-stone-200 bg-white divide-y divide-stone-100">
        {wines.map((wine) => (
          <li key={wine.id} className="px-4 py-3">
            {editing === wine.id ? (
              <PromoWineForm wine={wine} onDone={() => setEditing(null)} />
            ) : (
              <div className="flex items-center gap-3">
                <span className={`flex-1 ${wine.isActive ? "" : "text-stone-400"}`}>
                  {wine.name} · {wine.color}
                  {!wine.isActive && " (מוסתר)"}
                </span>
                <span className="font-bold">{formatShekels(wine.price)}</span>
                <button type="button" className="text-sm text-wine underline" onClick={() => setEditing(wine.id)}>
                  עריכה
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
