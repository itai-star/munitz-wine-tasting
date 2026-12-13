"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { errorClass, inputClass, labelClass, primaryButtonClass } from "@/components/auth/auth-form-styles"
import { WINE_COLORS } from "@/lib/promo"
import { deletePromoWine, savePromoWine } from "@/server/actions/promo-admin-actions"
import type { Result } from "@/types"

export type PromoWineRecord = {
  id: string
  name: string
  color: string
  price: number
  description: string | null
  imageUrl: string | null
  isActive: boolean
}

export function PromoWineForm({ wine, onDone }: { wine: PromoWineRecord | null; onDone: () => void }) {
  const router = useRouter()
  const [name, setName] = useState(wine?.name ?? "")
  const [color, setColor] = useState(WINE_COLORS.find((option) => option === wine?.color) ?? WINE_COLORS[0])
  const [price, setPrice] = useState(wine ? String(wine.price) : "")
  const [isActive, setIsActive] = useState(wine?.isActive ?? true)
  const [description, setDescription] = useState(wine?.description ?? "")
  const [imageUrl, setImageUrl] = useState(wine?.imageUrl ?? "")
  const [error, setError] = useState("")
  const [isSaving, setIsSaving] = useState(false)

  async function run(action: () => Promise<Result<void>>): Promise<void> {
    setIsSaving(true)
    setError("")
    const result = await action()
    setIsSaving(false)
    if (!result.success) return setError(result.error.message)
    router.refresh()
    onDone()
  }

  return (
    <form
      className="grid sm:grid-cols-3 gap-3 rounded-lg bg-stone-50 p-3"
      onSubmit={(event) => {
        event.preventDefault()
        void run(() => savePromoWine({ id: wine?.id ?? null, name, color, price: Number(price), isActive, description, imageUrl }))
      }}
    >
      <label className={labelClass}>
        שם היין
        <input className={`${inputClass} bg-white`} value={name} required onChange={(e) => setName(e.target.value)} />
      </label>
      <label className={labelClass}>
        צבע
        <select
          className={`${inputClass} bg-white`}
          value={color}
          onChange={(e) => setColor(WINE_COLORS.find((option) => option === e.target.value) ?? color)}
        >
          {WINE_COLORS.map((option) => <option key={option}>{option}</option>)}
        </select>
      </label>
      <label className={labelClass}>
        מחיר בשקלים
        <input className={`${inputClass} bg-white`} type="number" min="1" step="1" value={price} required onChange={(e) => setPrice(e.target.value)} />
      </label>
      <label className={`${labelClass} sm:col-span-3`}>
        תיאור קצר
        <textarea className={`${inputClass} bg-white`} rows={2} maxLength={200} value={description} onChange={(e) => setDescription(e.target.value)} />
      </label>
      <label className={`${labelClass} sm:col-span-3`}>
        קישור לתמונה מאתר היקב
        <input className={`${inputClass} bg-white`} type="url" dir="ltr" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
      </label>
      <label className="flex items-center gap-2 text-sm sm:col-span-3">
        <input type="checkbox" className="size-4 accent-wine" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
        מוצג ללקוחות
      </label>
      {error && <p role="alert" className={`${errorClass} sm:col-span-3`}>{error}</p>}
      <div className="flex gap-4 items-center sm:col-span-3">
        <button type="submit" disabled={isSaving} className={primaryButtonClass}>{isSaving ? "שומר..." : "שמירה"}</button>
        <button type="button" className="text-sm text-stone-600 underline" onClick={onDone}>ביטול</button>
        {wine && (
          <button
            type="button"
            className="text-sm text-red-700 underline ms-auto"
            onClick={() => confirm(`למחוק את ${wine.name} מרשימת המבצע?`) && void run(() => deletePromoWine(wine.id))}
          >
            מחיקה
          </button>
        )}
      </div>
    </form>
  )
}
