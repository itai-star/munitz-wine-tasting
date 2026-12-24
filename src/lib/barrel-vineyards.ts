// The barrel plan works on a variety, and a variety comes from several vineyards. This keeps track of what each vineyard
// of a variety still has for barrels, so each barrel can say where its grapes came from.

export const NO_VINEYARD = "ללא כרם"

export type VineyardState = { name: string; forecast: number; tankFresh: number; avail: number }

export type VineyardBarrels = {
  name: string
  // What the vineyard has for barrels, after the fresh wine, the wine already in barrels and the barrels made by hand.
  liters: number
  pureBarrels: number
  // What is left of the vineyard once its own whole barrels and the barrels blended from several vineyards are filled.
  leftoverLiters: number
}

// A barrel of one variety that is blended from the leftovers of several vineyards.
export type BlendBarrel = { parts: { vineyard: string; liters: number }[] }

export function vineyardKey(variety: string, vineyard: string): string {
  return `${variety}\u0001${vineyard}`
}

// Takes an amount out of several sources in proportion to what each has, never more than it has, and in whole liters.
// The rounding is settled by the largest remainders, so the parts always add up to the amount taken.
export function takeProportionally(available: number[], amount: number): number[] {
  const total = available.reduce((sum, value) => sum + Math.max(value, 0), 0)
  const wanted = Math.min(Math.max(amount, 0), total)
  if (wanted <= 0 || total <= 0) return available.map(() => 0)

  const exact = available.map((value) => (Math.max(value, 0) * wanted) / total)
  const taken = exact.map((value, index) => Math.min(Math.floor(value), available[index]))
  let rest = wanted - taken.reduce((sum, value) => sum + value, 0)
  const order = exact.map((value, index) => ({ index, fraction: value - Math.floor(value) })).sort((a, b) => b.fraction - a.fraction || a.index - b.index)
  for (const { index } of order) {
    if (rest <= 0) break
    if (taken[index] < available[index]) {
      taken[index] += 1
      rest -= 1
    }
  }
  return taken
}

// Each vineyard fills whole barrels on its own. What is left of the vineyards, each too little for a barrel, is poured
// together into blended barrels, the largest leftovers first so a barrel is made of as few vineyards as possible.
export function splitVariety(
  vineyards: { name: string; liters: number }[],
  barrelLiters: number,
): { vineyards: VineyardBarrels[]; blends: BlendBarrel[] } {
  const rows = vineyards.map((vineyard) => {
    const pureBarrels = Math.floor(vineyard.liters / barrelLiters)
    return { name: vineyard.name, liters: vineyard.liters, pureBarrels, leftoverLiters: vineyard.liters - pureBarrels * barrelLiters }
  })

  const blends: BlendBarrel[] = []
  const pool = rows.reduce((sum, row) => sum + row.leftoverLiters, 0)
  for (let formed = 0; formed < Math.floor(pool / barrelLiters); formed += 1) {
    const parts: BlendBarrel["parts"] = []
    let needed = barrelLiters
    const order = [...rows].sort((a, b) => b.leftoverLiters - a.leftoverLiters || a.name.localeCompare(b.name, "he"))
    for (const row of order) {
      if (needed <= 0) break
      const liters = Math.min(row.leftoverLiters, needed)
      if (liters <= 0) continue
      row.leftoverLiters -= liters
      needed -= liters
      parts.push({ vineyard: row.name, liters })
    }
    blends.push({ parts })
  }
  return { vineyards: rows, blends }
}
