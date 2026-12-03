import { prisma } from "@/lib/prisma"
import { computeSeason, localHour, multiYearAverage, seasonEnd, seasonOf, seasonStart } from "@/lib/chill"
import type { AveragePoint, ChillSample, ChillSeason } from "@/lib/chill"

const OUTDOOR_SENSOR = "outdoor"

export type StationChill = {
  stationId: string
  name: string
  block: string | null
  season: ChillSeason
  average: AveragePoint[]
  // How many previous seasons the average is built from.
  previousSeasons: number
}

export type ChillOverview = { year: number; years: number[]; stations: StationChill[] }

// The season shown by default: the one running now, or from April to October the one that ended last.
export function currentSeason(now: Date): number {
  const { date } = localHour(now)
  return seasonOf(date) ?? Number(date.slice(0, 4)) - 1
}

// Chill portions of every vineyard station for a season, with the average of the seasons before it.
export async function loadChill(requestedYear: number | null, now: Date = new Date()): Promise<ChillOverview> {
  const [stations, first] = await Promise.all([
    prisma.ecowittStation.findMany({ include: { block: { select: { name: true } } }, orderBy: { name: "asc" } }),
    prisma.ecowittSample.findFirst({ where: { sensorKey: OUTDOOR_SENSOR, temperatureC: { not: null } }, orderBy: { recordedAt: "asc" }, select: { recordedAt: true } }),
  ])

  const latest = currentSeason(now)
  const firstYear = first ? (seasonOf(localHour(first.recordedAt).date) ?? Number(localHour(first.recordedAt).date.slice(0, 4))) : latest
  const years = Array.from({ length: Math.max(1, latest - Math.min(firstYear, latest) + 1) }, (_, index) => latest - index)
  const year = requestedYear !== null && years.includes(requestedYear) ? requestedYear : latest

  // The samples of the season shown and of those before it, a day wider on both sides to cover the time zone.
  const seasons = years.filter((candidate) => candidate <= year)
  const rows = await prisma.ecowittSample.findMany({
    where: {
      sensorKey: OUTDOOR_SENSOR,
      temperatureC: { not: null },
      OR: seasons.map((season) => ({
        recordedAt: { gte: new Date(`${seasonStart(season)}T00:00:00+02:00`), lte: new Date(`${seasonEnd(season)}T23:59:59+03:00`) },
      })),
    },
    select: { stationId: true, recordedAt: true, temperatureC: true },
  })

  const byStation = new Map<string, ChillSample[]>()
  for (const row of rows) {
    if (row.temperatureC === null) continue
    const list = byStation.get(row.stationId) ?? []
    list.push({ recordedAt: row.recordedAt, temperatureC: row.temperatureC })
    byStation.set(row.stationId, list)
  }

  return {
    year,
    years,
    stations: stations.map((station): StationChill => {
      const samples = byStation.get(station.id) ?? []
      const season = computeSeason(samples, year, now)
      const previous = seasons.filter((candidate) => candidate < year).map((candidate) => computeSeason(samples, candidate, now)).filter((entry) => entry.daysWithData > 0)
      return {
        stationId: station.id,
        name: station.name,
        block: station.block?.name ?? null,
        season,
        average: multiYearAverage(season.days, previous),
        previousSeasons: previous.length,
      }
    }),
  }
}
