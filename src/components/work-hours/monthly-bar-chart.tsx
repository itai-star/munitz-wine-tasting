"use client"

import { Bar, BarChart, CartesianGrid, Cell, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

export type MonthBar = { month: number; label: string; current: number; previous: number }

// The current year wears the wine color; the year before is grey, as background for comparison.
const CURRENT_COLOR = "#722F37"
const PREVIOUS_COLOR = "#a8a29e"

type Props = {
  title: string
  rows: MonthBar[]
  year: number
  selectedMonth: number | null
  unit: "money" | "hours"
}

function formatValue(value: number, unit: Props["unit"]): string {
  const figure = value.toLocaleString("he-IL", { maximumFractionDigits: 0 })
  return unit === "money" ? `${figure} ₪` : `${figure} שעות`
}

export function MonthlyBarChart({ title, rows, year, selectedMonth, unit }: Props) {
  const hasPrevious = rows.some((row) => row.previous > 0)
  const opacityOf = (month: number) => (selectedMonth === null || selectedMonth === month ? 1 : 0.35)

  return (
    <section className="bg-white rounded-xl shadow-sm border border-stone-200 p-4">
      <h3 className="text-base font-bold text-stone-800 mb-3">{title}</h3>
      {/* The page reads right to left, so January sits on the right and the scale with it. */}
      <div dir="ltr">
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={rows} barGap={2} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="#e7e5e4" />
            <XAxis dataKey="month" reversed tick={{ fontSize: 12 }} tickLine={false} interval={0} />
            <YAxis
              orientation="right"
              width={52}
              tick={{ fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(value: number) => value.toLocaleString("he-IL")}
            />
            <Tooltip
              cursor={{ fill: "#f5f5f4" }}
              labelFormatter={(_, payload) => payload[0]?.payload.label ?? ""}
              formatter={(value, name) => [formatValue(Number(value), unit), name]}
              contentStyle={{ direction: "rtl" }}
            />
            {hasPrevious && (
              <Legend
                wrapperStyle={{ direction: "rtl", fontSize: 13 }}
                formatter={(value) => <span style={{ color: "#44403c", marginInline: 6 }}>{value}</span>}
              />
            )}
            {hasPrevious && (
              <Bar dataKey="previous" name={String(year - 1)} fill={PREVIOUS_COLOR} radius={[4, 4, 0, 0]} isAnimationActive={false}>
                {rows.map((row) => (
                  <Cell key={row.month} fillOpacity={opacityOf(row.month)} />
                ))}
              </Bar>
            )}
            <Bar dataKey="current" name={String(year)} fill={CURRENT_COLOR} radius={[4, 4, 0, 0]} isAnimationActive={false}>
              {rows.map((row) => (
                <Cell key={row.month} fillOpacity={opacityOf(row.month)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="text-xs text-stone-500 text-center">מספר החודש</p>
    </section>
  )
}
