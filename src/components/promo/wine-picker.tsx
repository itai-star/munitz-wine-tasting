import { WineRow } from "@/components/promo/wine-row"
import type { PromoWineOption } from "@/components/promo/wine-row"

type Props = {
  wines: PromoWineOption[]
  quantities: Record<string, number>
  missing: number
  onChange: (wineId: string, quantity: number) => void
}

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
        {wines.map((wine) => (
          <WineRow
            key={wine.id}
            wine={wine}
            quantity={quantities[wine.id] ?? 0}
            canAdd={missing > 0}
            onChange={(quantity) => onChange(wine.id, quantity)}
          />
        ))}
      </ul>
    </section>
  )
}
