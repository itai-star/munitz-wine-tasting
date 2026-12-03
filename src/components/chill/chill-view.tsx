"use client"

import { useState } from "react"
import { ChillChart } from "@/components/chill/chill-chart"
import type { ChillSeries } from "@/components/chill/chill-chart"
import type { StationChill } from "@/server/chill-data"

export const STATION_COLORS = ["#722F37", "#0f766e", "#b45309", "#1d4ed8", "#7c3aed", "#be185d"]
const AVERAGE_COLOR = "#78716c"

function dayText(date: string): string {
  return date.split("-").reverse().join(".")
}

function StationCard({ station, color, selected, onSelect, seasonStartDate }: { station: StationChill; color: string; selected: boolean; onSelect: () => void; seasonStartDate: string }) {
  const { season } = station
  const startsLate = season.firstDate !== null && season.firstDate > seasonStartDate
  const average = station.average.find((point) => point.date === season.lastDate)?.average ?? null
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`rounded-2xl border-2 bg-white p-4 text-start transition-colors ${selected ? "border-wine ring-2 ring-wine/20" : "border-stone-200 hover:border-stone-300"}`}
    >
      <span className="flex items-center gap-2 text-base font-extrabold text-stone-900">
        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
        {station.name}
        {station.block && <span className="text-sm font-semibold text-stone-500">{station.block}</span>}
      </span>
      <span className="mt-1 block text-4xl font-extrabold text-stone-900">
        <bdi>{season.daysWithData > 0 ? season.total : "—"}</bdi>
      </span>
      <span className="block text-sm font-semibold text-stone-600">מנות קור מצטברות</span>
      {season.daysWithData === 0 ? (
        <span className="mt-2 block text-sm font-bold text-amber-800">אין נתונים לעונה הזו</span>
      ) : (
        <span className="mt-2 block space-y-0.5 text-sm font-semibold text-stone-600">
          <span className="block">
            <bdi>{season.daysWithData}</bdi> ימים עם נתונים
            {season.hoursMissing > 0 && (
              <>
                {" "}
                · <bdi>{season.hoursMissing}</bdi> שעות חסרות
              </>
            )}
          </span>
          {startsLate && season.firstDate && (
            <span className="block font-bold text-amber-800">
              הנתונים מתחילים ב-<bdi>{dayText(season.firstDate)}</bdi>, ולא מתחילת העונה
            </span>
          )}
          {average !== null && (
            <span className="block">
              ממוצע רב שנתי באותו תאריך: <bdi>{average}</bdi>
            </span>
          )}
        </span>
      )}
    </button>
  )
}

// The stations of a season: their totals, the running total of one or of all on a chart, and the days behind them.
export function ChillView({ stations, seasonStartDate }: { stations: StationChill[]; seasonStartDate: string }) {
  const [selected, setSelected] = useState<string | null>(null)
  const shown = selected === null ? stations : stations.filter((station) => station.stationId === selected)
  const colorOf = (stationId: string): string => STATION_COLORS[stations.findIndex((station) => station.stationId === stationId) % STATION_COLORS.length]
  const dates = stations[0]?.season.days.map((day) => day.date) ?? []

  const series: ChillSeries[] = shown.map((station) => ({
    key: station.stationId,
    label: station.name,
    color: colorOf(station.stationId),
    // Days before the first measurement are not drawn, so a station that started late does not look like a cold-free start.
    values: station.season.days.map((day) => (station.season.firstDate !== null && day.date >= station.season.firstDate ? day.cumulative : null)),
  }))
  const single = selected === null ? null : shown[0]
  if (single && single.previousSeasons > 0) {
    series.push({ key: "average", label: single.previousSeasons === 1 ? "העונה הקודמת" : `ממוצע ${single.previousSeasons} עונות קודמות`, color: AVERAGE_COLOR, dashed: true, values: single.average.map((point) => point.average) })
  }
  const hasPrevious = stations.some((station) => station.previousSeasons > 0)
  const rows = dates.map((date, index) => ({ date, index })).reverse()

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 print:grid-cols-4">
        {stations.map((station) => (
          <StationCard
            key={station.stationId}
            station={station}
            color={colorOf(station.stationId)}
            selected={selected === station.stationId}
            onSelect={() => setSelected((current) => (current === station.stationId ? null : station.stationId))}
            seasonStartDate={seasonStartDate}
          />
        ))}
      </div>

      <section className="rounded-2xl border border-stone-200 bg-white p-4 space-y-3 break-inside-avoid" aria-label="גרף מנות קור">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-extrabold text-stone-900">מצטבר לאורך העונה</h2>
          <p className="text-sm font-semibold text-stone-500 print:hidden">{selected === null ? "לחיצה על כרם מציגה אותו לבד" : "לחיצה נוספת על הכרם מציגה את כולם"}</p>
        </div>
        <ChillChart dates={dates} series={series} />
        <p className="text-sm font-semibold text-stone-600">
          {hasPrevious ? (single ? "" : "כדי לראות את הממוצע הרב שנתי, בוחרים כרם.") : "השוואה לממוצע הרב שנתי תוצג כשיהיו נתונים של עונה קודמת."}
        </p>
      </section>

      <details className="rounded-2xl border border-stone-200 bg-white p-4 print:hidden">
        <summary className="cursor-pointer text-base font-extrabold text-stone-900">פירוט יומי ({dates.length} ימים)</summary>
        <div className="mt-3 max-h-[28rem] overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-white">
              <tr className="text-stone-600">
                <th scope="col" className="pb-1 pe-3 text-start">
                  תאריך
                </th>
                {stations.map((station) => (
                  <th key={station.stationId} scope="col" className="pb-1 pe-3 text-start">
                    {station.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ date, index }) => (
                <tr key={date} className="border-t border-stone-100">
                  <th scope="row" className="py-1 pe-3 text-start font-bold">
                    <bdi>{dayText(date)}</bdi>
                  </th>
                  {stations.map((station) => {
                    const day = station.season.days[index]
                    return (
                      <td key={station.stationId} className="py-1 pe-3">
                        {day && day.hours > 0 ? (
                          <>
                            <span className="font-extrabold text-stone-900">
                              <bdi>{day.points}</bdi>
                            </span>
                            <span className="text-stone-500">
                              {" "}
                              (<bdi>{day.cumulative}</bdi>)
                            </span>
                            {day.hours < 24 && <span className="ms-1 text-xs text-amber-700">{day.hours} ש׳</span>}
                          </>
                        ) : (
                          <span className="text-stone-400">—</span>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs font-semibold text-stone-500">בכל תא: מנות היום, ובסוגריים המצטבר. &quot;ש׳&quot; ליד ערך הוא מספר השעות שנמדדו, כשלא כל היממה.</p>
        </div>
      </details>
    </div>
  )
}
