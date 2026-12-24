"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createManualMixedBarrel, deleteManualMixedBarrel, updateManualMixedBarrel } from "@/server/actions/barrel-plan-actions"
import { BARREL_LITERS, neededLitersOf } from "@/lib/barrel-plan"
import { MAX_BARREL_LITERS, MIN_BARREL_LITERS } from "@/lib/barrel-room"
import type { ManualMixedResult } from "@/lib/barrel-plan"
import { BarrelIcons } from "@/components/finished-wine/barrel-parts"
import type { Result } from "@/types"

type PartDraft = { variety: string; blockId: string; liters: string }

export type VineyardOption = { id: string; name: string }

const FALLBACK_COLOR = "#a8a29e"
const MAX_PARTS = 12

const inputClass = "min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-base focus:border-wine focus:ring-2 focus:ring-wine/20 outline-none"
const smallButton = "min-h-10 rounded-lg border border-stone-300 px-3 text-sm font-bold text-stone-800 hover:bg-stone-50 transition-colors disabled:opacity-50"

function litersText(value: number): string {
  return `${value.toLocaleString("he-IL")} ליטר`
}

function emptyParts(): PartDraft[] {
  return [
    { variety: "", blockId: "", liters: "" },
    { variety: "", blockId: "", liters: "" },
  ]
}

function partLabel(part: { variety: string; vineyard: string | null }): string {
  return part.vineyard ? `${part.variety} · ${part.vineyard}` : part.variety
}

// Mixed barrels whose make-up is decided by hand. Each part has its liters in one barrel, from a variety and, if wanted, from one
// vineyard of it; they add up to what a barrel needs, and the wine is taken off the varieties before their own barrels are worked out.
export function ManualMixedBarrels({
  vintageId,
  barrels,
  varieties,
  vineyardsByVariety,
  colors,
}: {
  vintageId: string
  barrels: ManualMixedResult[]
  varieties: string[]
  vineyardsByVariety: Record<string, VineyardOption[]>
  colors: Record<string, string>
}) {
  const router = useRouter()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [count, setCount] = useState("1")
  const [standard, setStandard] = useState(true)
  const [barrelLiters, setBarrelLiters] = useState("")
  const [parts, setParts] = useState<PartDraft[]>(emptyParts)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")

  const total = parts.reduce((sum, part) => sum + (Number(part.liters) || 0), 0)
  const size = standard ? BARREL_LITERS : Number(barrelLiters)
  const sizeOk = size >= MIN_BARREL_LITERS && size <= MAX_BARREL_LITERS
  const needed = sizeOk ? neededLitersOf(size) : 0
  const totalOk = sizeOk && total === needed
  const numberOfBarrels = Math.max(Number(count) || 1, 1)

  function reset(): void {
    setEditingId(null)
    setCount("1")
    setStandard(true)
    setBarrelLiters("")
    setParts(emptyParts())
  }

  function startEdit(barrel: ManualMixedResult): void {
    setMessage("")
    setEditingId(barrel.id)
    setCount(String(barrel.count))
    setStandard(barrel.barrelLiters === BARREL_LITERS)
    setBarrelLiters(String(barrel.barrelLiters))
    setParts(
      barrel.parts.map((part) => ({
        variety: part.variety,
        blockId: vineyardsByVariety[part.variety]?.find((option) => option.name === part.vineyard)?.id ?? "",
        liters: String(part.perBarrelLiters),
      })),
    )
  }

  function setPart(index: number, change: Partial<PartDraft>): void {
    setParts((current) => current.map((part, position) => (position === index ? { ...part, ...change } : part)))
  }

  async function run(action: () => Promise<Result<unknown>>, done?: () => void): Promise<void> {
    setBusy(true)
    setMessage("")
    const result = await action()
    setBusy(false)
    if (result.success) {
      done?.()
      router.refresh()
    } else {
      setMessage(result.error.message)
    }
  }

  function save(event: React.FormEvent): void {
    event.preventDefault()
    const input = { count: Number(count), barrelLiters: size, parts: parts.map((part) => ({ variety: part.variety, blockId: part.blockId || null, liters: Number(part.liters) })) }
    void run(() => (editingId ? updateManualMixedBarrel({ id: editingId, ...input }) : createManualMixedBarrel({ vintageId, ...input })), reset)
  }

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
      <h4 className="text-lg font-extrabold text-stone-900">חביות מעורבות, הרכב ידני</h4>
      <p className="mt-1 text-sm text-stone-600">
        קובעים בעצמך מה יש בחבית מעורבת: זנים וכמה ליטרים מכל אחד בחבית אחת. אפשר גם לבחור כרם מסוים של הזן, ולהחליט איזה כרם הולך עם איזה
        כרם באותו זן. הסכום הוא חבית שלמה כולל היין למילוי: {neededLitersOf(BARREL_LITERS)} ליטר לחבית סטנדרטית, ובחבית בגודל אחר הסכום מחושב לפי הגודל שבחרת.
        היין יורד מהזנים לפני שמחשבים להם חביות שלמות, והחביות המעורבות האוטומטיות נבנות רק מהשאריות.
      </p>

      {message && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-bold text-red-700">
          {message}
        </p>
      )}

      {barrels.length > 0 && (
        <ul className="mt-4 space-y-3">
          {barrels.map((barrel) => (
            <li key={barrel.id} className="rounded-xl border border-stone-200 p-3 sm:p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <span className="text-base font-extrabold text-stone-900">
                  {barrel.count === 1 ? "חבית אחת" : `${barrel.count} חביות זהות`} · <bdi>{litersText(barrel.liters)}</bdi>
                  {barrel.barrelLiters !== BARREL_LITERS && (
                    <>
                      {" "}
                      · חבית של <bdi>{litersText(barrel.barrelLiters)}</bdi>
                    </>
                  )}
                </span>
                <span className="flex gap-2">
                  <button type="button" className={smallButton} onClick={() => startEdit(barrel)}>
                    עריכה
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    className="min-h-10 px-2 text-sm font-bold text-red-700 hover:underline disabled:opacity-50"
                    onClick={() => {
                      if (confirm("למחוק את החבית המעורבת? השיוך שלה לחבית מחדר החביות יימחק איתה.")) void run(() => deleteManualMixedBarrel(barrel.id))
                    }}
                  >
                    מחיקה
                  </button>
                </span>
              </div>
              <div className="mt-3">
                <BarrelIcons
                  items={Array.from({ length: barrel.count }, () => ({
                    colors: barrel.parts.map((part) => colors[part.variety] ?? FALLBACK_COLOR),
                    label: barrel.parts.map((part) => part.vineyard ?? part.variety).join(" + "),
                  }))}
                />
              </div>
              <ul className="mt-2 flex flex-wrap gap-2">
                {barrel.parts.map((part) => (
                  <li key={`${part.variety}-${part.vineyard}`} className="flex items-center gap-2 rounded-full bg-stone-100 px-3 py-1 text-sm font-bold text-stone-800">
                    <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: colors[part.variety] ?? FALLBACK_COLOR }} aria-hidden="true" />
                    {partLabel(part)} · <bdi>{litersText(part.perBarrelLiters)}</bdi> לחבית
                    {barrel.count > 1 && (
                      <>
                        {" "}
                        · סך הכול <bdi>{litersText(part.perBarrelLiters * barrel.count)}</bdi>
                      </>
                    )}
                  </li>
                ))}
              </ul>
              {barrel.shortLiters > 0 && (
                <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm font-bold text-amber-900">
                  אין מספיק יין לחבית הזאת: חסרים{" "}
                  {barrel.parts
                    .filter((part) => part.shortLiters > 0)
                    .map((part) => `${part.shortLiters.toLocaleString("he-IL")} ליטר מ${partLabel(part)}`)
                    .join(", ")}
                  .
                </p>
              )}
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={save} className="mt-4 rounded-xl border border-dashed border-stone-400 p-3 sm:p-4">
        <h5 className="text-base font-extrabold text-stone-900">{editingId ? "עריכת חבית מעורבת" : "חבית מעורבת חדשה"}</h5>

        <div className="mt-3 max-w-[10rem]">
          <label htmlFor="manual-count" className="mb-1 block text-sm font-bold text-stone-800">
            כמה חביות כאלה
          </label>
          <input id="manual-count" type="number" inputMode="numeric" min={1} max={50} className={inputClass} value={count} onChange={(event) => setCount(event.target.value)} required />
        </div>

        <div className="mt-3 space-y-2">
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-base font-bold text-stone-900" htmlFor="manual-standard">
            <input id="manual-standard" type="checkbox" className="h-5 w-5 accent-wine" checked={standard} onChange={(event) => setStandard(event.target.checked)} />
            חבית סטנדרטית ({BARREL_LITERS} ליטר, נדרשים {neededLitersOf(BARREL_LITERS)} ליטר יין)
          </label>
          {!standard && (
            <div className="max-w-[16rem]">
              <label htmlFor="manual-barrel-liters" className="mb-1 block text-sm font-bold text-stone-800">
                גודל החבית בליטרים
              </label>
              <input
                id="manual-barrel-liters"
                type="number"
                inputMode="numeric"
                min={MIN_BARREL_LITERS}
                max={MAX_BARREL_LITERS}
                className={inputClass}
                value={barrelLiters}
                onChange={(event) => setBarrelLiters(event.target.value)}
                required
              />
              {sizeOk && (
                <p className="mt-1 text-sm font-semibold text-stone-600">
                  נדרשים <bdi>{needed}</bdi> ליטר יין לחבית הזו, והסכום בשורות למטה צריך להגיע אליו.
                </p>
              )}
            </div>
          )}
        </div>

        <ul className="mt-3 space-y-2">
          {parts.map((part, index) => (
            <li key={index} className="grid grid-cols-[1fr_6.5rem_auto] items-end gap-2 sm:grid-cols-[1fr_1fr_6.5rem_auto]">
              <div>
                <label htmlFor={`manual-variety-${index}`} className="mb-1 block text-sm font-bold text-stone-800">
                  זן
                </label>
                <select
                  id={`manual-variety-${index}`}
                  className={inputClass}
                  value={part.variety}
                  onChange={(event) => setPart(index, { variety: event.target.value, blockId: "" })}
                  required
                >
                  <option value="">— בחירה —</option>
                  {varieties.map((variety) => (
                    <option key={variety} value={variety}>
                      {variety}
                    </option>
                  ))}
                </select>
              </div>
              <div className="order-4 col-span-3 sm:order-none sm:col-span-1">
                <label htmlFor={`manual-vineyard-${index}`} className="mb-1 block text-sm font-bold text-stone-800">
                  כרם
                </label>
                <select
                  id={`manual-vineyard-${index}`}
                  className={inputClass}
                  value={part.blockId}
                  disabled={part.variety === ""}
                  onChange={(event) => setPart(index, { blockId: event.target.value })}
                >
                  <option value="">כל הכרמים של הזן</option>
                  {(vineyardsByVariety[part.variety] ?? []).map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor={`manual-liters-${index}`} className="mb-1 block text-sm font-bold text-stone-800">
                  ליטרים לחבית
                </label>
                <input
                  id={`manual-liters-${index}`}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={neededLitersOf(MAX_BARREL_LITERS)}
                  className={inputClass}
                  value={part.liters}
                  onChange={(event) => setPart(index, { liters: event.target.value })}
                  required
                />
              </div>
              <button
                type="button"
                disabled={parts.length <= 2}
                aria-label="הסרת השורה מהחבית"
                onClick={() => setParts((current) => current.filter((_, position) => position !== index))}
                className="h-11 w-11 rounded-lg text-xl text-stone-500 hover:bg-stone-100 hover:text-stone-900 disabled:opacity-30"
              >
                ×
              </button>
              {numberOfBarrels > 1 && Number(part.liters) > 0 && (
                <p className="order-5 col-span-3 -mt-1 text-sm font-semibold text-stone-600 sm:col-span-4">
                  בכל {numberOfBarrels} החביות: <bdi>{litersText(Number(part.liters) * numberOfBarrels)}</bdi>
                </p>
              )}
            </li>
          ))}
        </ul>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={parts.length >= MAX_PARTS}
            className="min-h-10 rounded-full border border-dashed border-stone-400 px-4 text-sm font-bold text-stone-700 hover:bg-stone-50 disabled:opacity-40"
            onClick={() => setParts((current) => [...current, { variety: "", blockId: "", liters: "" }])}
          >
            + שורה נוספת
          </button>
          <span className={`text-sm font-extrabold ${totalOk ? "text-emerald-800" : "text-amber-800"}`}>
            סכום הליטרים: <bdi>{total}</bdi> מתוך <bdi>{needed}</bdi>{" "}
            {!sizeOk ? "(יש להזין גודל חבית)" : totalOk ? "✓" : total < needed ? `(חסרים ${needed - total})` : `(עודף ${total - needed})`}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={busy || !totalOk}
            className="min-h-11 rounded-lg bg-wine px-5 text-base font-bold text-white hover:bg-wine-dark transition-colors disabled:opacity-50"
          >
            {busy ? "שומר..." : editingId ? "שמירת שינויים" : "הוספת חבית מעורבת"}
          </button>
          {editingId && (
            <button type="button" className="min-h-10 px-2 text-sm font-bold text-stone-600 hover:underline" onClick={reset}>
              ביטול עריכה
            </button>
          )}
        </div>
      </form>
    </section>
  )
}
