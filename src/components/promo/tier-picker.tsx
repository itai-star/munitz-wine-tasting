import type { Tier, TierId } from "@/lib/promo"

type CardProps = { tier: Tier; isSelected: boolean; onSelect: (id: TierId) => void }

function TierRadio({ tier, isSelected, onSelect, accent }: CardProps & { accent: string }) {
  return (
    <input type="radio" name="tier" checked={isSelected} onChange={() => onSelect(tier.id)} className={`size-5 ${accent}`} />
  )
}

function FeaturedTier(props: CardProps) {
  const { tier, isSelected } = props
  return (
    <label
      className={`block cursor-pointer rounded-2xl bg-wine p-5 text-white shadow-lg ${
        isSelected ? "ring-4 ring-gold ring-offset-2" : ""
      }`}
    >
      <span className="flex items-center gap-3">
        <TierRadio {...props} accent="accent-gold" />
        <span className="flex-1 font-bold text-lg">{tier.title}</span>
        <span className="text-sm text-white/80">{tier.bottles} בקבוקים</span>
      </span>
      <span className="mt-3 block text-center text-2xl font-extrabold leading-tight text-gold-light text-balance">{tier.perk}</span>
      <span className="mt-3 block rounded-xl bg-white px-3 py-3 text-center text-base font-bold leading-snug text-wine-dark text-balance">
        {tier.bonus}
      </span>
      {tier.freeBottles > 0 && (
        <span className="mt-2 block text-center text-sm text-white/80">במתנה: ששת הבקבוקים הזולים מבין אלה שבחרתם</span>
      )}
    </label>
  )
}

function PlainTier(props: CardProps) {
  const { tier, isSelected } = props
  return (
    <label
      className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 bg-white px-4 py-3 ${
        isSelected ? "border-wine bg-wine-soft" : "border-stone-200"
      }`}
    >
      <TierRadio {...props} accent="accent-wine" />
      <span className="flex-1">
        <span className="block font-bold text-stone-800">{tier.title}</span>
        <span className="block text-sm text-wine">{tier.perk}</span>
      </span>
      <span className="text-sm text-stone-500 whitespace-nowrap">{tier.bottles} בקבוקים</span>
    </label>
  )
}

type Props = { tiers: Tier[]; selected: TierId; onSelect: (id: TierId) => void }

export function TierPicker({ tiers, selected, onSelect }: Props) {
  return (
    <fieldset>
      <legend className="text-lg font-bold text-stone-800 mb-3">כמה תרצו?</legend>
      <div className="space-y-3">
        {tiers.map((tier) => {
          const Card = tier.bonus ? FeaturedTier : PlainTier
          return <Card key={tier.id} tier={tier} isSelected={selected === tier.id} onSelect={onSelect} />
        })}
      </div>
    </fieldset>
  )
}
