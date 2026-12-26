/** How long the columns take to cover everything. Must match the sweep animation in index.css. */
export const COVERED_MS = 500

export const wantsLessMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches

const COLUMNS = Array.from({ length: 12 }, (_, i) => i)

/** Twelve on wide screens, six on small ones. */
export function Columns({ className }: { className: string }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-10 grid grid-cols-6 overflow-hidden split:grid-cols-12 motion-reduce:hidden">
      {COLUMNS.map((i) => (
        <span key={i} className={`${className} ${i > 5 ? "max-split:hidden" : ""}`} style={{ "--turn": i } as React.CSSProperties} />
      ))}
    </div>
  )
}

/** Columns close over the old note and open on the new one. The words underneath never move. */
export const Sweep = () => <Columns className="sweep-column" />

/**
 * An edge that moves in columns with the scroll. "band-edge" opens the dark band and only covers empty space.
 * "rise-edge" is the demo's top edge as it comes up over the title page.
 */
export function Edge({ className }: { className: "band-edge" | "rise-edge" }) {
  return (
    <div aria-hidden className={className}>
      {COLUMNS.map((i) => <span key={i} style={{ "--turn": i } as React.CSSProperties} />)}
    </div>
  )
}
