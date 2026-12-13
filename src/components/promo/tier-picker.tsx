import { TIERS } from "@/lib/promo"
import type { TierId } from "@/lib/promo"

export function TierPicker({ selected, onSelect }: { selected: TierId; onSelect: (id: TierId) => void }) {
  return (
    <fieldset>
      <legend className="text-lg font-bold text-stone-800 mb-3">כמה תרצו?</legend>
      <div className="space-y-2">
        {TIERS.map((tier) => (
          <label
            key={tier.id}
            className={`flex items-center gap-3 rounded-xl border-2 bg-white px-4 cursor-pointer ${
              tier.id === 3 ? "py-5" : "py-3"
            } ${selected === tier.id ? "border-wine bg-wine-soft" : "border-stone-200"}`}
          >
            <input
              type="radio"
              name="tier"
              checked={selected === tier.id}
              onChange={() => onSelect(tier.id)}
              className="size-5 accent-wine"
            />
            <span className="flex-1">
              <span className="block font-bold text-stone-800">{tier.title}</span>
              <span className="block text-sm text-wine">{tier.perk}</span>
            </span>
            <span className="text-sm text-stone-500 whitespace-nowrap">{tier.bottles} בקבוקים</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
