import { todayKey } from "@/lib/calendar-events"
import { blankDraft } from "@/lib/staffing"
import { StaffingBoard } from "@/components/staffing/staffing-board"
import { loadCategories } from "@/server/events-data"
import { loadEventChoices, loadEventDraft, loadStaff } from "@/server/staffing-data"

export const dynamic = "force-dynamic"

export default async function StaffingPage({ searchParams }: { searchParams: Promise<{ event?: string; saved?: string; rev?: string }> }) {
  const { event, saved, rev } = await searchParams
  const today = todayKey()
  const [staff, categories, choices, existing] = await Promise.all([
    loadStaff(),
    loadCategories(),
    loadEventChoices(today),
    event ? loadEventDraft(event) : null,
  ])

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-stone-800">שיבוץ צוות</h1>
      {event && !existing && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm font-bold text-amber-900">האירוע לא נמצא בלוח. אפשר ליצור אירוע חדש.</p>}
      {/* The key starts the board afresh for another event, and keeps unsaved work when only the staff list changes. */}
      <StaffingBoard
        key={`${event ?? "new"}:${rev ?? ""}`}
        initial={existing ?? blankDraft(today)}
        staff={staff}
        categories={categories}
        choices={choices}
        justSaved={saved === "1"}
      />
    </div>
  )
}
