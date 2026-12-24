import { CollapsibleSection } from "@/components/layout/collapsible-section"
import { addDays, todayKey } from "@/lib/calendar-events"
import { CHILLED_TANK_NAMES, daysBetween, formatDayNumeric } from "@/lib/fermentation-summary"
import type { FermentationRow } from "@/lib/fermentation-summary"
import { AverageNote, FermentationTable } from "@/components/fermentation/fermentation-summary"

const VINEYARD_MIN_PERCENT = 13
const MIN_BAR_PERCENT = 2.5

const RUNNING_BACKGROUND = "repeating-linear-gradient(135deg, #b45309 0, #b45309 6px, #fde68a 6px, #fde68a 10px)"

function tickStep(span: number): number {
  if (span <= 35) return 7
  if (span <= 100) return 14
  return 30
}

// Every fermentation of a chilled tank as a bar on one time line, so the length of each shows at a glance.
function Timeline({ rows }: { rows: FermentationRow[] }) {
  const today = todayKey()
  const first = rows.reduce((min, row) => (row.startDay < min ? row.startDay : min), rows[0].startDay)
  const last = rows.reduce((max, row) => {
    const end = row.endDay ?? today
    return end > max ? end : max
  }, first)
  const span = Math.max(1, daysBetween(first, last))
  const percent = (day: string) => (daysBetween(first, day) / span) * 100

  const step = tickStep(span)
  const ticks = Array.from({ length: Math.floor(span / step) + 1 }, (_, index) => addDays(first, index * step))

  return (
    <div>
      <div dir="ltr" className="space-y-3">
        {CHILLED_TANK_NAMES.map((tank) => (
          <div key={tank} className="flex items-center gap-2">
            <span className="w-14 shrink-0 text-sm font-extrabold text-stone-900">מכל {tank}</span>
            <div className="relative h-12 flex-1 rounded-lg bg-stone-100">
              {rows
                .filter((row) => row.tankName.trim() === tank)
                .map((row) => {
                  const left = percent(row.startDay)
                  const width = Math.max(percent(row.endDay ?? today) - left, MIN_BAR_PERCENT)
                  const title = `מכל ${tank} · ${row.vineyards || "ללא כרם"} · ${formatDayNumeric(row.startDay)} עד ${row.endDay ? formatDayNumeric(row.endDay) : "היום"} · ${row.days} ימים`
                  return (
                    <div
                      key={row.id}
                      title={title}
                      className={`absolute top-1 bottom-1 flex flex-col items-center justify-center overflow-hidden rounded-md px-1 text-center leading-tight ${
                        row.isRunning ? "text-stone-900 outline outline-1 outline-amber-700" : "bg-wine text-white"
                      }`}
                      style={{ left: `${left}%`, width: `${width}%`, background: row.isRunning ? RUNNING_BACKGROUND : undefined }}
                    >
                      <span className={`text-xs font-extrabold ${row.isRunning ? "rounded bg-white/85 px-1" : ""}`}>
                        {row.days}
                      </span>
                      {width >= VINEYARD_MIN_PERCENT && <span className="max-w-full truncate text-[10px]">{row.vineyards}</span>}
                    </div>
                  )
                })}
            </div>
          </div>
        ))}
        <div className="flex gap-2" aria-hidden="true">
          <span className="w-14 shrink-0" />
          <div className="relative h-5 flex-1">
            {ticks.map((tick) => (
              <span
                key={tick}
                className="absolute -translate-x-1/2 whitespace-nowrap text-[11px] font-semibold text-stone-600"
                style={{ left: `${percent(tick)}%` }}
              >
                {formatDayNumeric(tick).slice(0, -5)}
              </span>
            ))}
          </div>
        </div>
      </div>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-stone-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-wine" aria-hidden="true" /> תסיסה שהסתיימה
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm" style={{ background: RUNNING_BACKGROUND }} aria-hidden="true" /> עדיין בתסיסה
        </span>
        <span>אורך הפס הוא משך התסיסה, והמספר בתוכו הוא מספר הימים.</span>
      </p>
    </div>
  )
}

export function ChilledTanks({ rows }: { rows: FermentationRow[] }) {
  return (
    <CollapsibleSection title="נצילות מכלים מקוררים">
      {rows.length === 0 ? (
        <p className="rounded-xl border border-stone-200 bg-white p-4 text-sm text-stone-500">
          אין עדיין תסיסות במכלים {CHILLED_TANK_NAMES.join(" ו-")} בעונה הזו.
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
          <div>
            <FermentationTable rows={rows} />
            <AverageNote rows={rows} />
          </div>
          <div className="rounded-xl border border-stone-200 bg-white p-3 sm:p-4">
            <Timeline rows={rows} />
          </div>
        </div>
      )}
    </CollapsibleSection>
  )
}
