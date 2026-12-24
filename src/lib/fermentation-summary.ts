import { parseDayKey, todayKey, toDayKey } from "@/lib/calendar-events"
import type { DayKey } from "@/lib/calendar-events"

// The two tanks that have cooling. A fermentation counts as one of theirs by the tank name.
export const CHILLED_TANK_NAMES = ["1", "2"] as const

const MS_PER_DAY = 86_400_000

export type FermentationSource = {
  id: string
  tankName: string
  startDate: Date
  endDate: Date | null
  status: string
  createdAt: Date
  vineyards: string[]
}

export type FermentationRow = {
  id: string
  tankName: string
  vineyards: string
  startDay: DayKey
  // Empty while the fermentation is still running.
  endDay: DayKey | null
  // Whole days from the start day to the end day, or to today while it still runs.
  days: number
  isRunning: boolean
}

export function formatDayNumeric(key: DayKey): string {
  return `${Number(key.slice(8, 10))}.${Number(key.slice(5, 7))}.${key.slice(0, 4)}`
}

export function daysBetween(from: DayKey, to: DayKey): number {
  const start = parseDayKey(from)
  const end = parseDayKey(to)
  if (!start || !end) return 0
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / MS_PER_DAY))
}

// The day a fermentation was marked finished is a calendar day in Israel, whatever the time of the press.
export function endDayOf(batch: Pick<FermentationSource, "status" | "endDate">): DayKey | null {
  return batch.status === "completed" && batch.endDate ? todayKey(batch.endDate) : null
}

// One row per fermentation, in the order the tanks were taken in.
export function summarizeFermentations(batches: FermentationSource[], now: Date = new Date()): FermentationRow[] {
  const today = todayKey(now)
  return [...batches]
    .sort((a, b) => a.startDate.getTime() - b.startDate.getTime() || a.createdAt.getTime() - b.createdAt.getTime())
    .map((batch) => {
      const startDay = toDayKey(batch.startDate)
      const endDay = endDayOf(batch)
      return {
        id: batch.id,
        tankName: batch.tankName,
        vineyards: batch.vineyards.join(", "),
        startDay,
        endDay,
        days: daysBetween(startDay, endDay ?? today),
        isRunning: endDay === null,
      }
    })
}

export function isChilledTank(tankName: string): boolean {
  return (CHILLED_TANK_NAMES as readonly string[]).includes(tankName.trim())
}

// The average length of the fermentations that are over, or null when none is.
export function averageDays(rows: FermentationRow[]): number | null {
  const finished = rows.filter((row) => !row.isRunning)
  if (finished.length === 0) return null
  return finished.reduce((sum, row) => sum + row.days, 0) / finished.length
}

export function formatAverageDays(value: number): string {
  return value.toLocaleString("he-IL", { maximumFractionDigits: 1 })
}
