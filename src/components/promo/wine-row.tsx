import Image from "next/image"
import { formatShekels } from "@/lib/promo"

export type PromoWineOption = {
  id: string
  name: string
  color: string
  price: number
  description: string | null
  imageUrl: string | null
}

type Props = {
  wine: PromoWineOption
  quantity: number
  canAdd: boolean
  onChange: (quantity: number) => void
}

const stepClass =
  "size-10 rounded-full border border-stone-300 text-xl leading-none text-wine disabled:opacity-30 disabled:cursor-default"

const COLOR_CLASSES: Record<string, string> = {
  "אדום": "bg-wine-soft text-wine-dark",
  "לבן": "bg-amber-50 text-amber-800",
  "רוזה": "bg-rose-50 text-rose-700",
}

export function WineRow({ wine, quantity, canAdd, onChange }: Props) {
  return (
    <li className="flex gap-3 px-3 py-3">
      <div className="relative w-20 shrink-0 self-stretch min-h-28">
        {wine.imageUrl && <Image src={wine.imageUrl} alt={`בקבוק ${wine.name}`} fill sizes="80px" className="object-contain" />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-stone-800">{wine.name}</span>
          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${COLOR_CLASSES[wine.color] ?? "bg-stone-100"}`}>
            {wine.color}
          </span>
        </p>
        {wine.description && <p className="mt-1 text-sm leading-snug text-stone-600">{wine.description}</p>}
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="font-medium text-stone-800">{formatShekels(wine.price)}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className={stepClass}
              aria-label={`להוריד בקבוק ${wine.name}`}
              disabled={quantity === 0}
              onClick={() => onChange(quantity - 1)}
            >
              −
            </button>
            <span className="w-7 text-center font-bold tabular-nums">{quantity}</span>
            <button
              type="button"
              className={stepClass}
              aria-label={`להוסיף בקבוק ${wine.name}`}
              disabled={!canAdd}
              onClick={() => onChange(quantity + 1)}
            >
              +
            </button>
          </div>
        </div>
      </div>
    </li>
  )
}
