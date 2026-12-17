import type { Tier, TierId, TierStock } from "@/lib/promo"

type CardProps = { tier: Tier; stock?: TierStock; isSelected: boolean; onSelect: (id: TierId) => void }

function TierRadio({ tier, stock, isSelected, onSelect, accent }: CardProps & { accent: string }) {
  return (
    <input
      type="radio"
      name="tier"
      checked={isSelected}
      disabled={stock?.left === 0}
      onChange={() => onSelect(tier.id)}
      className={`size-5 ${accent}`}
    />
  )
}

function StockNote({ stock }: { stock: TierStock }) {
  return (
    <span className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm">
      <span>מוגבל ל-{stock.total} יחידות</span>
      <span className="rounded-full bg-gold px-3 py-1 font-bold text-wine-dark tabular-nums">
        {stock.left > 0 ? `נותרו ${stock.left} מתוך ${stock.total}` : "אזל המלאי"}
      </span>
    </span>
  )
}

function FeaturedTier(props: CardProps) {
  const { tier, stock, isSelected } = props
  return (
    <label
      className={`block rounded-2xl bg-wine p-5 text-white shadow-lg ${stock?.left === 0 ? "opacity-60" : "cursor-pointer"} ${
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
      {stock && <StockNote stock={stock} />}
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

type Props = { tiers: Tier[]; stock: TierStock[]; selected: TierId; onSelect: (id: TierId) => void }

export function TierPicker({ tiers, stock, selected, onSelect }: Props) {
  return (
    <fieldset>
      <legend className="text-lg font-bold text-stone-800 mb-3">כמה תרצו?</legend>
      <div className="space-y-3">
        {tiers.map((tier) => {
          const Card = tier.bonus ? FeaturedTier : PlainTier
          const limit = stock.find((item) => item.tierId === tier.id)
          return <Card key={tier.id} tier={tier} stock={limit} isSelected={selected === tier.id} onSelect={onSelect} />
        })}
      </div>
    </fieldset>
  )
}
