import { CHILL_RULES, seasonEnd, seasonStart } from "@/lib/chill"
import { ChillView } from "@/components/chill/chill-view"
import { SeasonSelect } from "@/components/chill/season-select"
import { PrintButton } from "@/components/season-summary/print-button"
import { loadChill } from "@/server/chill-data"

export const dynamic = "force-dynamic"

function dayText(date: string): string {
  return date.split("-").reverse().join(".")
}

// Chill portions of the winter for every vineyard that has a weather station.
export default async function ChillPortionsPage({ searchParams }: { searchParams: Promise<{ season?: string }> }) {
  const requested = Number((await searchParams).season)
  const { year, years, stations } = await loadChill(Number.isInteger(requested) && requested > 0 ? requested : null)

  return (
    <div className="space-y-5">
      <style>{"@media print { @page { size: A4 landscape; margin: 10mm } }"}</style>

      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <h1 className="text-2xl font-bold text-stone-800">מנות קור</h1>
        <div className="flex flex-wrap items-center gap-3">
          <SeasonSelect year={year} years={years} />
          <a
            href={`/api/chill/export?season=${year}`}
            download
            className="inline-flex min-h-10 items-center rounded-lg border border-stone-300 px-4 text-sm font-bold text-stone-800 hover:bg-stone-50"
          >
            ייצוא לאקסל
          </a>
          <PrintButton label="ייצוא PDF" />
        </div>
      </div>

      <header className="hidden print:block">
        <h1 className="text-2xl font-extrabold text-stone-900">יקב מוניץ, מנות קור חורף {year}</h1>
      </header>

      <p className="text-base font-bold text-stone-700">
        חורף {year}: מ-<bdi>{dayText(seasonStart(year))}</bdi> עד <bdi>{dayText(seasonEnd(year))}</bdi>
      </p>

      {stations.length === 0 ? (
        <p className="rounded-2xl border border-stone-200 bg-white p-6 text-base font-semibold text-stone-700">אין תחנות מזג אוויר. מוסיפים תחנה במסך ניטור כרמים.</p>
      ) : (
        <ChillView stations={stations} seasonStartDate={seasonStart(year)} />
      )}

      <section className="rounded-2xl border border-stone-200 bg-white p-4 break-inside-avoid" aria-label="כללי החישוב">
        <h2 className="text-lg font-extrabold text-stone-900">כללי החישוב</h2>
        <ol className="mt-2 list-decimal space-y-1 ps-5 text-sm font-semibold text-stone-700">
          {CHILL_RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ol>
      </section>
    </div>
  )
}
