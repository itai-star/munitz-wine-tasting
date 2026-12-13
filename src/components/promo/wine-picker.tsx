import { formatShekels } from "@/lib/promo"

export type PromoWineOption = { id: string; name: string; color: string; price: number }

type Props = {
  wines: PromoWineOption[]
  quantities: Record<string, number>
  missing: number
  onChange: (wineId: string, quantity: number) => void
}

const stepClass =
  "size-10 rounded-full border border-stone-300 text-xl leading-none text-wine disabled:opacity-30 disabled:cursor-default"

function counterText(missing: number): string {
  if (missing > 0) return `נשאר לבחור ${missing} בקבוקים`
  if (missing < 0) return `${-missing} בקבוקים יותר מדי`
  return "הבחירה הושלמה"
}

export function WinePicker({ wines, quantities, missing, onChange }: Props) {
  return (
    <section aria-labelledby="wines-title">
      <h2 id="wines-title" className="text-lg font-bold text-stone-800 mb-2">אילו יינות?</h2>
      <p
        aria-live="polite"
        className={`sticky top-0 z-10 rounded-lg px-3 py-2 text-center font-medium text-white ${
          missing === 0 ? "bg-emerald-700" : "bg-wine-dark"
        }`}
      >
        {counterText(missing)}
      </p>
      <ul className="mt-2 divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white">
        {wines.map((wine) => {
          const quantity = quantities[wine.id] ?? 0
          return (
            <li key={wine.id} className="flex items-center gap-3 px-4 py-3">
              <span className="flex-1">
                <span className="block font-medium text-stone-800">{wine.name}</span>
                <span className="block text-sm text-stone-500">{wine.color} · {formatShekels(wine.price)}</span>
              </span>
              <button
                type="button"
                className={stepClass}
                aria-label={`להוריד בקבוק ${wine.name}`}
                disabled={quantity === 0}
                onClick={() => onChange(wine.id, quantity - 1)}
              >
                −
              </button>
              <span className="w-7 text-center font-bold tabular-nums">{quantity}</span>
              <button
                type="button"
                className={stepClass}
                aria-label={`להוסיף בקבוק ${wine.name}`}
                disabled={missing <= 0}
                onClick={() => onChange(wine.id, quantity + 1)}
              >
                +
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
