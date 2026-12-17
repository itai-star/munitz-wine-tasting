"use client"

import { useCallback, useRef, useState } from "react"

export type DragSource = { staffId: string; fromShift: string | null }

export type DragState = DragSource & { x: number; y: number; over: string | null }

// Where a person can be let go: a shift, the staff list, or nowhere.
export const STAFF_LIST_TARGET = "staff-list"

const DRAG_THRESHOLD_PX = 6
const SCROLL_EDGE_PX = 100
const SCROLL_STEP_PX = 9

function targetAt(x: number, y: number): string | null {
  return document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-drop]")?.dataset.drop ?? null
}

// Dragging built on pointer events, because the browser's own drag does not work on a touch screen.
export function useStaffDrag(onDrop: (source: DragSource, target: string | null) => void) {
  const [drag, setDrag] = useState<DragState | null>(null)
  const justDragged = useRef(false)

  const start = useCallback(
    (event: React.PointerEvent, source: DragSource) => {
      if (event.button !== 0) return
      const pointerId = event.pointerId
      const origin = { x: event.clientX, y: event.clientY }
      let point = origin
      let active = false
      let frame = 0

      const show = () => setDrag({ ...source, ...point, over: targetAt(point.x, point.y) })

      // Scrolls the page while someone is held near its top or bottom edge.
      const scroll = () => {
        if (targetAt(point.x, point.y) !== STAFF_LIST_TARGET) {
          const step = point.y < SCROLL_EDGE_PX ? -SCROLL_STEP_PX : point.y > window.innerHeight - SCROLL_EDGE_PX ? SCROLL_STEP_PX : 0
          if (step !== 0) {
            window.scrollBy(0, step)
            show()
          }
        }
        frame = requestAnimationFrame(scroll)
      }

      const move = (moved: PointerEvent) => {
        if (moved.pointerId !== pointerId) return
        point = { x: moved.clientX, y: moved.clientY }
        if (!active) {
          if (Math.hypot(point.x - origin.x, point.y - origin.y) < DRAG_THRESHOLD_PX) return
          active = true
          frame = requestAnimationFrame(scroll)
        }
        show()
      }

      const end = (ended: PointerEvent) => {
        if (ended.pointerId !== pointerId) return
        window.removeEventListener("pointermove", move)
        window.removeEventListener("pointerup", end)
        window.removeEventListener("pointercancel", end)
        cancelAnimationFrame(frame)
        setDrag(null)
        if (!active) return
        // The click that follows a drag must not count as picking the person.
        justDragged.current = true
        window.setTimeout(() => (justDragged.current = false), 0)
        if (ended.type === "pointerup") onDrop(source, targetAt(ended.clientX, ended.clientY))
      }

      window.addEventListener("pointermove", move)
      window.addEventListener("pointerup", end)
      window.addEventListener("pointercancel", end)
    },
    [onDrop],
  )

  const wasDragged = useCallback(() => justDragged.current, [])

  return { drag, start, wasDragged }
}
