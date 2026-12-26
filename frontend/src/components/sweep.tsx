/** How long the columns take to cover everything. Must match the sweep animation in index.css. */
export const COVERED_MS = 500

export const wantsLessMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches

const COLUMNS = Array.from({ length: 12 }, (_, i) => i)

/** Columns close over the old note and open on the new one. The words underneath never move. */
export function Sweep() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-10 grid grid-cols-6 overflow-hidden split:grid-cols-12 motion-reduce:hidden">
      {COLUMNS.map((i) => (
        <span key={i} className={`sweep-column ${i > 5 ? "max-split:hidden" : ""}`} style={{ "--turn": i } as React.CSSProperties} />
      ))}
    </div>
  )
}

/** The top edge of a dark band, opening in columns as it scrolls in. It only ever covers empty space. */
export function BandEdge() {
  return (
    <div aria-hidden className="band-edge">
      {COLUMNS.map((i) => <span key={i} style={{ "--turn": i } as React.CSSProperties} />)}
    </div>
  )
}
