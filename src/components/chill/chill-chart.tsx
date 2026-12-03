"use client"

import { useEffect, useRef, useState } from "react"

export type ChillSeries = { key: string; label: string; color: string; dashed?: boolean; values: (number | null)[] }

const DEFAULT_WIDTH = 900
const PAD = { top: 16, right: 16, bottom: 34, left: 48 }
const Y_STEPS = 5

function dayText(date: string): string {
  const [, month, day] = date.split("-")
  return `${Number(day)}.${Number(month)}`
}

function niceMax(value: number): number {
  if (value <= 10) return 10
  const unit = 10 ** Math.floor(Math.log10(value))
  return Math.ceil(value / (unit / 2)) * (unit / 2)
}

// A line chart of running totals over the days of a season, drawn as SVG that scales to the page and to print. Dragging the
// mouse or a finger over it shows the values of one day.
export function ChillChart({ dates, series }: { dates: string[]; series: ChillSeries[] }) {
  const [hover, setHover] = useState<number | null>(null)
  // The drawing is as wide as the space it gets, so its text stays readable on a phone.
  const [WIDTH, setWidth] = useState(DEFAULT_WIDTH)
  const container = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = container.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setWidth(Math.round(entry.contentRect.width))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  const HEIGHT = Math.round(Math.max(260, Math.min(400, WIDTH * 0.45)))
  const max = niceMax(Math.max(0, ...series.flatMap((line) => line.values.map((value) => value ?? 0))))
  const plotWidth = WIDTH - PAD.left - PAD.right
  const plotHeight = HEIGHT - PAD.top - PAD.bottom
  const x = (index: number): number => PAD.left + (dates.length <= 1 ? 0 : (index / (dates.length - 1)) * plotWidth)
  const y = (value: number): number => PAD.top + plotHeight - (value / max) * plotHeight

  // A label at the start of every month, and the first day.
  const ticks = dates.map((date, index) => ({ date, index })).filter(({ date, index }) => index === 0 || date.endsWith("-01"))

  function pathOf(values: (number | null)[]): string {
    let path = ""
    let drawing = false
    values.forEach((value, index) => {
      if (value === null) {
        drawing = false
        return
      }
      path += `${drawing ? "L" : "M"}${x(index).toFixed(1)},${y(value).toFixed(1)}`
      drawing = true
    })
    return path
  }

  function pick(clientX: number, element: SVGSVGElement): void {
    const box = element.getBoundingClientRect()
    const position = ((clientX - box.left) / box.width) * WIDTH
    const index = Math.round(((position - PAD.left) / plotWidth) * (dates.length - 1))
    setHover(Math.max(0, Math.min(dates.length - 1, index)))
  }

  return (
    <div ref={container} className="space-y-2">
      <ul className="flex flex-wrap gap-x-4 gap-y-1">
        {series.map((line) => (
          <li key={line.key} className="flex items-center gap-2 text-sm font-bold text-stone-800">
            <span className="inline-block h-0 w-6 border-t-4" style={{ borderColor: line.color, borderStyle: line.dashed ? "dashed" : "solid" }} aria-hidden="true" />
            {line.label}
          </li>
        ))}
      </ul>
      <p className="min-h-5 text-sm font-bold text-stone-700" aria-live="polite">
        {hover !== null && dates[hover] && (
          <>
            <bdi>{dayText(dates[hover])}</bdi>
            {series.map((line) => (
              <span key={line.key} className="ms-3" style={{ color: line.color }}>
                {line.label}: <bdi>{line.values[hover] ?? "—"}</bdi>
              </span>
            ))}
          </>
        )}
      </p>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full h-auto touch-pan-y select-none"
        style={{ direction: "ltr" }}
        role="img"
        aria-label="מנות קור מצטברות לאורך העונה"
        onMouseMove={(event) => pick(event.clientX, event.currentTarget)}
        onTouchMove={(event) => pick(event.touches[0].clientX, event.currentTarget)}
        onMouseLeave={() => setHover(null)}
      >
        {Array.from({ length: Y_STEPS + 1 }, (_, step) => {
          const value = (max / Y_STEPS) * step
          return (
            <g key={step}>
              <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(value)} y2={y(value)} stroke="#e7e5e4" />
              <text x={PAD.left - 8} y={y(value) + 4} textAnchor="end" fontSize="13" fill="#57534e">
                {Math.round(value)}
              </text>
            </g>
          )
        })}
        {ticks.map(({ date, index }) => (
          <text key={date} x={x(index)} y={HEIGHT - 10} textAnchor={index === 0 ? "start" : "middle"} fontSize="13" fill="#57534e">
            {dayText(date)}
          </text>
        ))}
        {series.map((line) => (
          <path key={line.key} d={pathOf(line.values)} fill="none" stroke={line.color} strokeWidth={line.dashed ? 2 : 3} strokeDasharray={line.dashed ? "8 6" : undefined} strokeLinejoin="round" strokeLinecap="round" />
        ))}
        {/* A line with a single day would not be visible, so its point is drawn. */}
        {series.map((line) => {
          const present = line.values.flatMap((value, index) => (value === null ? [] : [{ value, index }]))
          return present.length === 1 ? <circle key={line.key} cx={x(present[0].index)} cy={y(present[0].value)} r={4} fill={line.color} /> : null
        })}
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + plotHeight} stroke="#a8a29e" strokeDasharray="4 4" />}
      </svg>
    </div>
  )
}
