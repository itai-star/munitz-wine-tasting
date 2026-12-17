import type { FinishedWineTypeKey } from "@/lib/finished-wine-volumes"

export type ColorGroupKey = "red" | "white" | "other"

export type ColorGroup<T> = { key: ColorGroupKey; label: string; records: T[] }

const GROUPS: { key: ColorGroupKey; label: string; types: (FinishedWineTypeKey | null)[] }[] = [
  { key: "red", label: "יין אדום", types: ["RED"] },
  { key: "white", label: "יין לבן ורוזה", types: ["WHITE", "ROSE"] },
  { key: "other", label: "רענן וללא סוג", types: ["FRESH", null] },
]

// Red and white with rosé press very differently, so their yields are never mixed. The third group
// is shown only when it has tanks, so no tank drops out of the figures unnoticed.
export function splitByColor<T extends { wineType: FinishedWineTypeKey | null }>(records: T[]): ColorGroup<T>[] {
  return GROUPS.map(({ key, label, types }) => ({ key, label, records: records.filter((record) => types.includes(record.wineType)) })).filter(
    (group) => group.key !== "other" || group.records.length > 0
  )
}
