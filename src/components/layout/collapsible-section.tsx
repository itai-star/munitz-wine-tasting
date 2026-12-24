import type { ReactNode } from "react"

type CollapsibleSectionProps = {
  title: string
  children: ReactNode
  className?: string
  titleClassName?: string
}

// Open by default. Pressing the title row folds everything but the title away. The browser keeps the
// open state itself, so it survives the page refreshing after a save.
export function CollapsibleSection({
  title,
  children,
  className = "",
  titleClassName = "text-lg font-extrabold text-stone-900",
}: CollapsibleSectionProps) {
  return (
    <details open className={`group ${className}`}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-wine [&::-webkit-details-marker]:hidden">
        <svg
          viewBox="0 0 20 20"
          className="h-5 w-5 shrink-0 rotate-90 text-stone-500 transition-transform group-open:rotate-0"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m5 7.5 5 5 5-5" />
        </svg>
        <h3 className={titleClassName}>{title}</h3>
      </summary>
      <div className="mt-1">{children}</div>
    </details>
  )
}
