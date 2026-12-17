"use client"

import { usePathname, useRouter } from "next/navigation"
import { PROMOS } from "@/lib/promo"

export function PromoFilter({ selected }: { selected: string[] }) {
  const router = useRouter()
  const pathname = usePathname()

  function toggle(code: string, isShown: boolean): void {
    const next = isShown ? [...selected, code] : selected.filter((current) => current !== code)
    router.replace(`${pathname}?${new URLSearchParams(next.map((current) => ["promo", current]))}`, { scroll: false })
  }

  return (
    <fieldset className="rounded-xl border border-stone-200 bg-white p-4">
      <legend className="px-1 text-sm text-stone-500">אילו מבצעים להציג</legend>
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        {PROMOS.map((promo) => {
          const isShown = selected.includes(promo.code)
          return (
            <label key={promo.code} className="flex items-center gap-2">
              <input
                type="checkbox"
                className="size-4 accent-wine"
                checked={isShown}
                // At least one promo stays on screen.
                disabled={isShown && selected.length === 1}
                onChange={(event) => toggle(promo.code, event.target.checked)}
              />
              <span className="font-medium text-stone-800">{promo.name}</span>
              <span dir="ltr" className="text-xs text-stone-500">{promo.code}</span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
