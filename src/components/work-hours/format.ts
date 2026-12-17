export function formatHours(hours: number): string {
  return hours.toLocaleString("he-IL", { maximumFractionDigits: 2 })
}

export const FIELD_CLASS =
  "border border-stone-300 rounded-lg px-3 py-2 text-base bg-white focus:ring-2 focus:ring-wine/20 focus:border-wine outline-none"
