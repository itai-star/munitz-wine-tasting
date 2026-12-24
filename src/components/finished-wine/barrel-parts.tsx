const VARIETY_COLORS = [
  "#722F37",
  "#a16207",
  "#166534",
  "#1d4ed8",
  "#7e22ce",
  "#0f766e",
  "#c2410c",
  "#4d7c0f",
  "#be185d",
  "#475569",
  "#0e7490",
  "#854d0e",
]

// A variety keeps its colour wherever it appears, because colours follow the alphabetical order of the names.
export function colorsByVariety(varieties: string[]): Map<string, string> {
  const sorted = Array.from(new Set(varieties)).sort((a, b) => a.localeCompare(b, "he"))
  return new Map(sorted.map((variety, index) => [variety, VARIETY_COLORS[index % VARIETY_COLORS.length]]))
}

const MAX_ICONS = 60

function stripes(colors: string[]): string {
  if (colors.length <= 1) return colors[0] ?? "#a8a29e"
  const width = 100 / colors.length
  const stops = colors.map((color, index) => `${color} ${index * width}% ${(index + 1) * width}%`)
  return `linear-gradient(90deg, ${stops.join(", ")})`
}

// A barrel drawn in plain CSS. A mixed barrel is striped with the colours that share it. The size is a multiple of the standard
// barrel, so a larger barrel is drawn larger.
export function BarrelIcon({ colors, scale = 1, large = false }: { colors: string[]; scale?: number; large?: boolean }) {
  const width = (large ? 44 : 24) * scale
  const height = (large ? 58 : 32) * scale
  return (
    <span
      className="relative inline-block shrink-0 overflow-hidden rounded-[45%/18%] ring-1 ring-black/25"
      style={{ width, height, background: stripes(colors) }}
      aria-hidden="true"
    >
      <span className="absolute inset-x-0 top-[22%] h-[3px] bg-white/55" />
      <span className="absolute inset-x-0 bottom-[22%] h-[3px] bg-white/55" />
    </span>
  )
}

// The same colour in a paler shade, to tell the vineyards of one variety apart in a striped barrel.
export function paler(color: string): string {
  const value = color.replace("#", "")
  if (value.length !== 6) return color
  const mix = (offset: number): string => {
    const channel = parseInt(value.slice(offset, offset + 2), 16)
    return Math.round(channel + (255 - channel) * 0.55).toString(16).padStart(2, "0")
  }
  return `#${mix(0)}${mix(2)}${mix(4)}`
}

export type BarrelItem = { colors: string[]; label: string }

// A barrel of the plan, drawn larger with what is in it written below: the vineyard its grapes came from.
export function BarrelIcons({ items }: { items: BarrelItem[] }) {
  if (items.length === 0) return null
  const shown = items.slice(0, MAX_ICONS)
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-3" aria-label={`${items.length} חביות`}>
      {shown.map((item, index) => (
        <li key={index} className="flex w-[5.5rem] flex-col items-center gap-1.5">
          <BarrelIcon colors={item.colors} large />
          <span className="text-center text-sm font-bold leading-tight text-stone-800 break-words">{item.label}</span>
        </li>
      ))}
      {items.length > shown.length && <li className="self-center text-sm font-bold text-stone-600">+{items.length - shown.length}</li>}
    </ul>
  )
}

export function BarrelRow({ count, colors }: { count: number; colors: string[] }) {
  if (count <= 0) return null
  const shown = Math.min(count, MAX_ICONS)
  return (
    <div className="flex flex-wrap gap-1.5" role="img" aria-label={`${count} חביות`}>
      {Array.from({ length: shown }, (_, index) => (
        <BarrelIcon key={index} colors={colors} />
      ))}
      {count > shown && <span className="self-center text-sm font-bold text-stone-600">+{count - shown}</span>}
    </div>
  )
}

export function barrelsText(count: number): string {
  if (count === 1) return "חבית אחת"
  return `${count.toLocaleString("he-IL")} חביות`
}

export function litersText(value: number): string {
  return `${value.toLocaleString("he-IL")} ליטר`
}
