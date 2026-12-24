"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { deleteFreshTankAllocation, setFreshTankAllocation } from "@/server/actions/barrel-plan-actions"
import type { Result } from "@/types"

export type FreshTank = {
  id: string
  tank: string
  variety: string
  vineyard: string | null
  forecastLiters: number
  freshLiters: number
}

const inputClass = "min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-base focus:border-wine focus:ring-2 focus:ring-wine/20 outline-none"
const smallButton = "min-h-10 rounded-lg border border-stone-300 px-3 text-sm font-bold text-stone-800 hover:bg-stone-50 transition-colors disabled:opacity-50"

function litersText(value: number): string {
  return `${value.toLocaleString("he-IL")} ליטר`
}

function tankLabel(tank: FreshTank): string {
  return `${tank.tank} · ${tank.variety}${tank.vineyard ? ` · ${tank.vineyard}` : ""}`
}

// Fresh wine taken out of one red tank: the liters of the tank that are bottled as fresh and need no barrel.
export function FreshTankEditor({ tanks }: { tanks: FreshTank[] }) {
  const router = useRouter()
  const [tankId, setTankId] = useState("")
  const [liters, setLiters] = useState("")
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")

  const diverted = tanks.filter((tank) => tank.freshLiters > 0)
  const picked = tanks.find((tank) => tank.id === tankId)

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
    void run(
      () => setFreshTankAllocation({ finishedWineId: tankId, liters: Number(liters) }),
      () => {
        setTankId("")
        setLiters("")
      },
    )
  }

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
      <h4 className="text-lg font-extrabold text-stone-900">רענן ממכל מסוים</h4>
      <p className="mt-1 text-sm text-stone-600">
        בוחרים מכל יין אדום וכמה ליטרים ממנו מיועדים לרענן. הם יורדים מהצפי של המכל, וחביות הזן מחושבות רק על מה שנשאר.
      </p>

      {message && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-bold text-red-700">
          {message}
        </p>
      )}

      <form onSubmit={save} className="mt-4 grid gap-3 sm:grid-cols-[1fr_10rem_auto] sm:items-end">
        <div>
          <label htmlFor="fresh-tank" className="mb-1 block text-sm font-bold text-stone-800">
            מכל
          </label>
          <select id="fresh-tank" className={inputClass} value={tankId} onChange={(event) => setTankId(event.target.value)} required>
            <option value="">— בחירה —</option>
            {tanks.map((tank) => (
              <option key={tank.id} value={tank.id}>
                {tankLabel(tank)} (צפי {tank.forecastLiters.toLocaleString("he-IL")} ליטר)
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="fresh-tank-liters" className="mb-1 block text-sm font-bold text-stone-800">
            ליטרים לרענן
          </label>
          <input
            id="fresh-tank-liters"
            type="number"
            inputMode="numeric"
            min={1}
            max={picked?.forecastLiters || undefined}
            className={inputClass}
            value={liters}
            onChange={(event) => setLiters(event.target.value)}
            required
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="min-h-11 rounded-lg bg-wine px-5 text-base font-bold text-white hover:bg-wine-dark transition-colors disabled:opacity-50"
        >
          {busy ? "שומר..." : "שמירה"}
        </button>
      </form>

      {diverted.length > 0 && (
        <ul className="mt-4 space-y-2">
          {diverted.map((tank) => (
            <li key={tank.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-stone-200 p-3">
              <span className="text-base font-bold text-stone-900">{tankLabel(tank)}</span>
              <span className="text-base font-extrabold text-stone-900">
                <bdi>{litersText(tank.freshLiters)}</bdi>
              </span>
              <span className="text-sm font-semibold text-stone-600">
                מתוך צפי <bdi>{litersText(tank.forecastLiters)}</bdi>, נשארים לחביות <bdi>{litersText(Math.max(tank.forecastLiters - tank.freshLiters, 0))}</bdi>
              </span>
              {tank.freshLiters > tank.forecastLiters && (
                <span className="text-sm font-bold text-amber-800">גבוה מהצפי, מחושבים {litersText(tank.forecastLiters)}</span>
              )}
              <span className="ms-auto flex gap-2">
                <button
                  type="button"
                  className={smallButton}
                  onClick={() => {
                    setTankId(tank.id)
                    setLiters(String(tank.freshLiters))
                  }}
                >
                  עריכה
                </button>
                <button
                  type="button"
                  disabled={busy}
                  className="min-h-10 px-2 text-sm font-bold text-red-700 hover:underline disabled:opacity-50"
                  onClick={() => {
                    if (confirm(`להחזיר את הרענן של מכל ${tank.tank} לחביות?`)) void run(() => deleteFreshTankAllocation(tank.id))
                  }}
                >
                  הסרה
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
