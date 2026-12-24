import {
  BARREL_LITERS,
  EXPECTED_LOSS_PERCENT,
  LITERS_PER_BARREL_WITH_TOPPING,
  TOPPING_LITERS_PER_BARREL,
  forecastFinalLiters,
  planBarrels,
} from "@/lib/barrel-plan"
import type { BarrelCombination, BarrelPlan, ManualMixedInput, MixedBarrels, VarietyBarrels } from "@/lib/barrel-plan"
import { stateInYear } from "@/lib/barrel-room"
import type { BarrelRow as BarrelRoomRow } from "@/lib/barrel-room"
import type { PlanTank, PlannedAssignment } from "@/server/barrel-plan-data"
import { CollapsibleSection } from "@/components/layout/collapsible-section"
import { Card, Kpi } from "@/components/sales/sales-parts"
import { BarrelIcons, barrelsText, colorsByVariety, litersText, paler } from "@/components/finished-wine/barrel-parts"
import type { BarrelItem } from "@/components/finished-wine/barrel-parts"
import { BarrelCombinationsEditor } from "@/components/finished-wine/barrel-combinations-editor"
import { BarrelLeftovers } from "@/components/finished-wine/barrel-leftovers"
import { FreshAllocationsEditor } from "@/components/finished-wine/fresh-allocations-editor"
import type { FreshEntry } from "@/components/finished-wine/fresh-allocations-editor"
import { FreshTankEditor } from "@/components/finished-wine/fresh-tank-editor"
import { ManualMixedBarrels } from "@/components/finished-wine/manual-mixed-barrels"
import type { VineyardOption } from "@/components/finished-wine/manual-mixed-barrels"
import { BarrelAssignments } from "@/components/finished-wine/barrel-assignments"
import type { AssignmentGroup } from "@/components/finished-wine/barrel-assignments"

function StatusBadge({ plan }: { plan: BarrelPlan }) {
  if (plan.isFinal) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300 px-3 py-1 text-sm font-extrabold">
        <span aria-hidden="true">✓</span> נתון סופי
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 px-3 py-1 text-sm font-extrabold">
      <span aria-hidden="true">◐</span> נתון חלקי
    </span>
  )
}

function missingText(leftover: number): string {
  return `חסרים ${(LITERS_PER_BARREL_WITH_TOPPING - leftover).toLocaleString("he-IL")} ליטר לחבית נוספת`
}

// One icon for each barrel of the variety, each saying where its grapes came from: a vineyard's own barrels, and the barrels
// blended from the leftovers of several vineyards of the variety.
function varietyBarrelItems(entry: VarietyBarrels, color: string): BarrelItem[] {
  const own = entry.vineyards.flatMap((vineyard) => Array.from({ length: vineyard.pureBarrels }, () => ({ colors: [color], label: vineyard.name })))
  const blended = entry.blends.map((blend) => ({
    colors: blend.parts.map((_, index) => (index % 2 === 0 ? color : paler(color))),
    label: blend.parts.map((part) => part.vineyard).join(" + "),
  }))
  return [...own, ...blended]
}

function VarietyRow({ entry, color }: { entry: VarietyBarrels; color: string }) {
  return (
    <li className="rounded-xl border border-stone-200 p-3.5 sm:p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="flex items-center gap-2 text-lg font-extrabold text-stone-900">
          <span className="h-3.5 w-3.5 rounded-sm" style={{ backgroundColor: color }} aria-hidden="true" />
          {entry.variety}
        </span>
        <span className="text-xl font-extrabold text-stone-900">{entry.barrels > 0 ? barrelsText(entry.barrels) : "אין חבית שלמה"}</span>
      </div>
      <p className={`mt-1 text-sm font-bold ${entry.isFinal ? "text-emerald-800" : "text-amber-800"}`}>
        {entry.isFinal ? "✓ סופי" : "◐ חלקי"} · <bdi>{entry.tanksAtLastStage}</bdi> מתוך <bdi>{entry.tanks}</bdi> מכלים נמדדו אחרי שפייה שנייה
        {entry.isFinal ? "" : ", והשאר בהערכה"} · {entry.isFinal ? "סך הכול" : "צפי"} <bdi>{litersText(entry.liters)}</bdi>
      </p>
      {entry.freshLiters > 0 && (
        <p className="mt-1 inline-block rounded-full bg-cyan-100 border border-cyan-300 px-3 py-0.5 text-sm font-extrabold text-cyan-900">
          מתוכם רענן, בלי חבית: <bdi>{litersText(entry.freshLiters)}</bdi>
        </p>
      )}
      {entry.manualLiters > 0 && (
        <p className="mt-1 inline-block rounded-full bg-violet-100 border border-violet-300 px-3 py-0.5 text-sm font-extrabold text-violet-900">
          בחביות מעורבות ידניות: <bdi>{litersText(entry.manualLiters)}</bdi>
        </p>
      )}
      {entry.inBarrelsLiters > 0 && (
        <p className="mt-1 ms-2 inline-block rounded-full bg-emerald-100 border border-emerald-300 px-3 py-0.5 text-sm font-extrabold text-emerald-900">
          כבר בחביות: <bdi>{litersText(entry.inBarrelsLiters)}</bdi> (כ-<bdi>{(entry.inBarrelsLiters / LITERS_PER_BARREL_WITH_TOPPING).toFixed(1)}</bdi> חביות)
        </p>
      )}
      {entry.barrels > 0 && (
        <div className="mt-3">
          <BarrelIcons items={varietyBarrelItems(entry, color)} />
          {entry.blends.length > 0 && (
            <p className="mt-2 text-sm font-semibold text-stone-600">
              חביות עם כמה כרמים הן הרכב אוטומטי מהשאריות של כרמי הזן. אפשר להחליט ידנית איזה כרם הולך עם איזה, בחלק &quot;חביות מעורבות, הרכב ידני&quot;.
            </p>
          )}
        </div>
      )}
      {entry.vineyards.length > 1 && (
        <ul className="mt-3 space-y-1 text-sm">
          {entry.vineyards.map((vineyard) => (
            <li key={vineyard.name} className="flex flex-wrap justify-between gap-x-3">
              <span className="font-bold text-stone-800">{vineyard.name}</span>
              <span className="font-semibold text-stone-600">
                <bdi>{litersText(vineyard.liters)}</bdi> · {vineyard.pureBarrels > 0 ? barrelsText(vineyard.pureBarrels) : "אין חבית שלמה"}
              </span>
            </li>
          ))}
        </ul>
      )}
      <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        <div className="flex justify-between gap-3">
          <dt className="font-semibold text-stone-600">יין למילוי ({TOPPING_LITERS_PER_BARREL} ליטר לחבית)</dt>
          <dd className="font-extrabold text-stone-900"><bdi>{litersText(entry.toppingLiters)}</bdi></dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="font-semibold text-stone-600">שארית</dt>
          <dd className="font-extrabold text-stone-900"><bdi>{litersText(entry.leftoverLiters)}</bdi></dd>
        </div>
      </dl>
      {entry.leftoverLiters > 0 && (
        <p className="mt-1 text-sm font-semibold text-stone-600">
          {entry.inMixedPool
            ? `${entry.mixedLiters.toLocaleString("he-IL")} ליטר מהשארית נכנסים לחביות מעורבות.${
                entry.remainingLiters > 0 ? ` נשארים בלי חבית ${entry.remainingLiters.toLocaleString("he-IL")} ליטר.` : ""
              }`
            : missingText(entry.leftoverLiters)}
        </p>
      )}
    </li>
  )
}

function MixedRow({ entry, colors }: { entry: MixedBarrels; colors: Map<string, string> }) {
  const names = Array.from(new Set([...entry.drawn, ...entry.available].map((part) => part.variety)))
  const paint = entry.drawn.map((part) => colors.get(part.variety) ?? "#a8a29e")
  return (
    <li className="rounded-xl border border-stone-200 p-3.5 sm:p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="text-lg font-extrabold text-stone-900">{names.join(" + ")}</span>
        <span className="text-xl font-extrabold text-stone-900">{entry.barrels > 0 ? barrelsText(entry.barrels) : "אין חבית מעורבת"}</span>
      </div>
      {entry.barrels > 0 && (
        <>
          <div className="mt-3">
            <BarrelIcons items={Array.from({ length: entry.barrels }, () => ({ colors: paint, label: names.join(" + ") }))} />
          </div>
          <ul className="mt-3 flex flex-wrap gap-2">
            {entry.drawn.map((part) => (
              <li key={part.variety} className="flex items-center gap-2 rounded-full bg-stone-100 px-3 py-1 text-sm font-bold text-stone-800">
                <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: colors.get(part.variety) }} aria-hidden="true" />
                {part.variety} · <bdi>{litersText(part.liters)}</bdi>
              </li>
            ))}
          </ul>
          <dl className="mt-3 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="font-semibold text-stone-600">יין למילוי</dt>
              <dd className="font-extrabold text-stone-900"><bdi>{litersText(entry.toppingLiters)}</bdi></dd>
            </div>
          </dl>
        </>
      )}
      {entry.availableLiters > 0 && (
        <p className="mt-2 text-sm font-semibold text-stone-600">
          נשאר זמין לשילוב הזה <bdi>{litersText(entry.availableLiters)}</bdi> ({entry.available.map((part) => `${part.variety} ${part.liters}`).join(", ")}).{" "}
          {entry.availableLiters < LITERS_PER_BARREL_WITH_TOPPING && missingText(entry.availableLiters)}
        </p>
      )}
    </li>
  )
}

function assignmentGroups(plan: BarrelPlan, assignments: PlannedAssignment[], barrels: Map<string, BarrelRoomRow>, colors: Map<string, string>): AssignmentGroup[] {
  const assignedOf = (match: (pick: PlannedAssignment) => boolean) =>
    assignments.flatMap((pick) => {
      const barrel = barrels.get(pick.barrelId)
      return barrel && match(pick) ? [{ id: pick.id, barrel }] : []
    })

  const pure = plan.varieties
    .map((entry) => ({
      key: `variety:${entry.variety}`,
      label: `${entry.variety} · ${barrelsText(entry.barrels)}`,
      color: colors.get(entry.variety) ?? "#a8a29e",
      slots: entry.barrels,
      target: { variety: entry.variety },
      assigned: assignedOf((pick) => pick.variety === entry.variety),
    }))
    .filter((group) => group.slots > 0 || group.assigned.length > 0)

  const manual = plan.manual.map((entry) => ({
    key: `mixed:${entry.id}`,
    label: `מעורבת ידנית: ${entry.parts.map((part) => `${part.variety} ${part.perBarrelLiters} ליטר`).join(" + ")}`,
    color: colors.get(entry.parts[0]?.variety ?? "") ?? "#a8a29e",
    slots: entry.count,
    target: { mixedId: entry.id },
    assigned: assignedOf((pick) => pick.mixedId === entry.id),
  }))

  return [...pure, ...manual]
}

export function FinishedWineBarrels({
  vintageId,
  vintageYear,
  records,
  combinations,
  allVarieties,
  freshEntries,
  inBarrels,
  inBarrelsByVineyard,
  manualMixed,
  allBarrels,
  retiredBarrelIds,
  assignments,
}: {
  vintageId: string
  vintageYear: number
  records: PlanTank[]
  combinations: BarrelCombination[]
  allVarieties: string[]
  freshEntries: FreshEntry[]
  inBarrels: { variety: string; liters: number }[]
  inBarrelsByVineyard: { key: string; liters: number }[]
  manualMixed: ManualMixedInput[]
  allBarrels: BarrelRoomRow[]
  retiredBarrelIds: string[]
  assignments: PlannedAssignment[]
}) {
  const plan = planBarrels(
    records,
    combinations,
    new Map(freshEntries.map((entry) => [entry.variety, entry.liters])),
    new Map(inBarrels.map((entry) => [entry.variety, entry.liters])),
    manualMixed,
    new Map(inBarrelsByVineyard.map((entry) => [entry.key, entry.liters])),
  )
  const vineyardsByVariety: Record<string, VineyardOption[]> = {}
  for (const record of records) {
    if (record.wineType !== "RED" || !record.variety || !record.blockId || !record.vineyard) continue
    const options = vineyardsByVariety[record.variety] ?? []
    if (!options.some((option) => option.id === record.blockId)) options.push({ id: record.blockId, name: record.vineyard })
    vineyardsByVariety[record.variety] = options.sort((a, b) => a.name.localeCompare(b.name, "he"))
  }
  const colors = colorsByVariety([...allVarieties, ...plan.varieties.map((entry) => entry.variety)])
  const redTanks = records
    .filter((record) => record.wineType === "RED" && record.variety)
    .map((record) => ({
      id: record.id,
      tank: record.tank,
      variety: record.variety ?? "",
      vineyard: record.vineyard,
      forecastLiters: forecastFinalLiters(record) ?? 0,
      freshLiters: record.freshLiters ?? 0,
    }))
    .filter((tank) => tank.forecastLiters > 0)
  const retired = new Set(retiredBarrelIds)
  const barrelOptions = allBarrels.filter((barrel) => stateInYear(barrel, vintageYear) === "IN_STOCK" && !retired.has(barrel.id))
  const barrelById = new Map(allBarrels.map((barrel) => [barrel.id, barrel]))

  return (
    <CollapsibleSection title="צפי חביות ליין אדום">
      {plan.tanks > 0 && (
        <a
          href={`/api/finished-wine/barrels/export?vintage=${vintageYear}`}
          download
          className="inline-flex min-h-10 items-center rounded-lg border border-stone-300 px-4 text-sm font-bold text-stone-800 hover:bg-stone-50 transition-colors"
        >
          ייצוא לאקסל
        </a>
      )}
      <p className="text-sm text-stone-600 mt-2 mb-4">
        חבית היא {BARREL_LITERS} ליטר. לכל חבית מפרישים בנפרד {TOPPING_LITERS_PER_BARREL} ליטר מאותו יין למילוי, ולכן כל חבית דורשת{" "}
        {LITERS_PER_BARREL_WITH_TOPPING} ליטר. כל זן ממלא חביות לבדו, ורק מה שנשאר מתחת לחבית שלמה מתאחד עם זנים מהשילובים המאושרים.
        הכמות לכל מכל היא המדידה שלו אחרי שפייה שנייה, ואם עוד אין כזו, הכמות אחרי פראס פחות פחת צפוי של {EXPECTED_LOSS_PERCENT}%. רק יין אדום
        נכנס לחביות.
      </p>

      {plan.tanks === 0 ? (
        <Card>
          <p className="text-base text-stone-500">אין עדיין רשומות יין אדום עם זן מוגדר לבציר הזה.</p>
        </Card>
      ) : (
        <div className="space-y-4 sm:space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <Kpi label="סך החביות לתכנון" value={String(plan.totalBarrels)} />
            <Kpi label="חביות של זן אחד" value={String(plan.pureBarrels)} />
            <Kpi label="חביות מעורבות" value={String(plan.mixedBarrels)} />
            <Kpi label="יין למילוי" value={litersText(plan.toppingLiters)} />
          </div>

          <div
            className={`rounded-2xl border border-s-8 p-4 ${
              plan.isFinal ? "border-emerald-300 border-s-emerald-500 bg-emerald-50" : "border-amber-300 border-s-amber-500 bg-amber-50"
            }`}
          >
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge plan={plan} />
              <p className="text-sm font-bold text-stone-800">
                <bdi>{plan.tanksAtLastStage}</bdi> מתוך <bdi>{plan.tanks}</bdi> מכלי יין אדום נמדדו אחרי שפייה שנייה, והשאר בהערכה של פחת{" "}
                {EXPECTED_LOSS_PERCENT}% מהכמות אחרי פראס.
              </p>
            </div>
            <p className="mt-2 text-sm font-semibold text-stone-700">
              {plan.inBarrelsLiters > 0 && (
                <>
                  כבר בחביות: <bdi>{litersText(plan.inBarrelsLiters)}</bdi> (יורד מהיין שעוד צריך לתכנן) ·{" "}
                </>
              )}
              יין שנשאר בלי חבית: <bdi>{litersText(plan.remainderLiters)}</bdi>
              {plan.tanksWithoutVariety > 0 && ` · ${plan.tanksWithoutVariety} מכלים ללא כרם או זן לא נכללו בחישוב`}
            </p>
          </div>

          <FreshTankEditor tanks={redTanks} />

          <FreshAllocationsEditor
            vintageId={vintageId}
            varieties={plan.varieties.map((entry) => ({ variety: entry.variety, forecastLiters: entry.liters })).sort((a, b) => a.variety.localeCompare(b.variety, "he"))}
            entries={freshEntries}
            freshTankLiters={plan.freshTankLiters}
            freshManualLiters={plan.freshManualLiters}
          />

          <Card title="חביות לפי זן" note="ממוין מהזן עם מספר החביות הגבוה ביותר לנמוך.">
            <ul className="space-y-3">
              {plan.varieties.map((entry) => (
                <VarietyRow key={entry.variety} entry={entry} color={colors.get(entry.variety) ?? "#a8a29e"} />
              ))}
            </ul>
          </Card>

          {plan.mixed.length > 0 && (
            <Card title="חביות מעורבות" note="נבנות רק מהשאריות של זנים בשילובים מאושרים, כדי שיהיו כמה שפחות.">
              <ul className="space-y-3">
                {plan.mixed.map((entry) => (
                  <MixedRow key={entry.combinationId} entry={entry} colors={colors} />
                ))}
              </ul>
            </Card>
          )}

          <ManualMixedBarrels
            vintageId={vintageId}
            barrels={plan.manual}
            varieties={Array.from(colors.keys())}
            vineyardsByVariety={vineyardsByVariety}
            colors={Object.fromEntries(colors)}
          />

          <BarrelLeftovers plan={plan} combinations={combinations} colors={colors} />

          <BarrelAssignments
            vintageId={vintageId}
            groups={assignmentGroups(plan, assignments, barrelById, colors)}
            options={barrelOptions}
          />
        </div>
      )}

      <BarrelCombinationsEditor combinations={combinations} redVarieties={allVarieties} colors={Object.fromEntries(colors)} />
    </CollapsibleSection>
  )
}
