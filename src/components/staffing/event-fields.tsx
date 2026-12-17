"use client"

import type { CategoryRow } from "@/lib/calendar-events"
import type { EventDraft } from "@/lib/staffing"

const inputClass = "w-full min-h-11 rounded-lg border border-stone-300 bg-white px-3 text-base outline-none focus:border-wine focus:ring-2 focus:ring-wine/20"
const labelClass = "block text-sm font-bold text-stone-800 mb-1"

export function EventFields({ draft, categories, onChange }: { draft: EventDraft; categories: CategoryRow[]; onChange: (draft: EventDraft) => void }) {
  return (
    <section className="grid gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:grid-cols-2">
      <label>
        <span className={labelClass}>קטגוריה *</span>
        <select className={inputClass} value={draft.categoryId} onChange={(event) => onChange({ ...draft, categoryId: event.target.value })} required>
          <option value="">— בחירה —</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className={labelClass}>פרטי האירוע *</span>
        <input className={inputClass} value={draft.details} maxLength={500} onChange={(event) => onChange({ ...draft, details: event.target.value })} required />
      </label>
      <label>
        <span className={labelClass}>עיר</span>
        <input className={inputClass} value={draft.city} maxLength={60} onChange={(event) => onChange({ ...draft, city: event.target.value })} />
      </label>
      <label>
        <span className={labelClass}>רחוב</span>
        <input className={inputClass} value={draft.street} maxLength={60} onChange={(event) => onChange({ ...draft, street: event.target.value })} />
      </label>
    </section>
  )
}
