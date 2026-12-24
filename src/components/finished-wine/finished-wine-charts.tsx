"use client"

import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { CollapsibleSection } from "@/components/layout/collapsible-section"
import {
  averageWineEfficiency,
  calculateWineEfficiency,
  type WineEfficiencyStages,
} from "@/lib/wine-efficiency"

const STAGE_LABELS = ["אחרי פראס", "אחרי שפייה ראשונה", "אחרי שפייה שנייה"] as const

type ChartRow = { stage: string; value: number | null }

function toChartRows(efficiency: ReturnType<typeof calculateWineEfficiency>): ChartRow[] {
  return [
    { stage: STAGE_LABELS[0], value: efficiency.afterPressing },
    { stage: STAGE_LABELS[1], value: efficiency.afterFirstRacking },
    { stage: STAGE_LABELS[2], value: efficiency.afterSecondRacking },
  ]
}

const CARD_CLASS = "bg-white rounded-xl shadow-sm border border-stone-200 p-4"
const CHART_TITLE_CLASS = "text-sm font-medium text-stone-700"

function ChartCard({ title, collapsible, children }: { title: string; collapsible: boolean; children: React.ReactNode }) {
  if (collapsible) {
    return (
      <CollapsibleSection title={title} className={CARD_CLASS} titleClassName={CHART_TITLE_CLASS}>
        {children}
      </CollapsibleSection>
    )
  }
  return (
    <div className={CARD_CLASS}>
      <h3 className={`${CHART_TITLE_CLASS} mb-3`}>{title}</h3>
      {children}
    </div>
  )
}

function EfficiencyBarChart({ title, rows, collapsible = false }: { title: string; rows: ChartRow[]; collapsible?: boolean }) {
  const hasData = rows.some((r) => r.value != null)
  if (!hasData) {
    return (
      <ChartCard title={title} collapsible={collapsible}>
        <p className="text-stone-400 text-sm text-center py-8">אין עדיין מספיק נתונים לחישוב נצילות</p>
      </ChartCard>
    )
  }

  return (
    <ChartCard title={title} collapsible={collapsible}>
      {/* Without this the axis figures are drawn over the bars on a right-to-left page. */}
      <div dir="ltr">
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={rows}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
            <XAxis dataKey="stage" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} unit="%" domain={[0, 100]} />
            <Tooltip
              formatter={(value) => [`${Number(value).toFixed(1)}%`, "נצילות"]}
            />
            <Bar dataKey="value" fill="#7c2d3f" radius={[4, 4, 0, 0]}>
              <LabelList
                dataKey="value"
                position="center"
                formatter={(value) => {
                  const num = typeof value === "number" ? value : Number(value)
                  return Number.isFinite(num) ? `${num.toFixed(1)}%` : ""
                }}
                style={{ fill: "#ffffff", fontSize: 13, fontWeight: 700 }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  )
}

export function FinishedWineStageChart({ record }: { record: WineEfficiencyStages }) {
  const efficiency = calculateWineEfficiency(record)
  return <EfficiencyBarChart title="נצילות לפי שלב" rows={toChartRows(efficiency)} />
}

export function FinishedWineAverageChart({ title, records }: { title: string; records: WineEfficiencyStages[] }) {
  const heading = `נצילות ממוצעת לבציר – ${title}`
  if (records.length === 0) {
    return (
      <ChartCard title={heading} collapsible>
        <p className="text-stone-400 text-sm text-center py-8">אין עדיין רשומות יין מוכן לבציר זה</p>
      </ChartCard>
    )
  }
  return <EfficiencyBarChart title={heading} rows={toChartRows(averageWineEfficiency(records))} collapsible />
}
