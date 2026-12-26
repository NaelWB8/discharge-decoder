import { OPENING } from "@/lib/examples"

/** The three pieces make one rounded panel: in a row on wide screens, two above one on phones. */
const PANEL = [
  "ml-[calc(var(--side)-var(--out))] rounded-l-panel pl-(--out)",
  "max-split:mr-[calc(var(--side)-var(--out))] max-split:rounded-r-panel",
  "max-split:mx-[calc(var(--side)-var(--out))] max-split:rounded-panel max-split:pl-(--out) split:rounded-r-panel split:pr-[0.4em]",
]

/**
 * The shorthand from the sample note, with each meaning directly underneath. The largest words after the title page.
 * A dark stretch runs down the joins as they scroll into view.
 */
export function Opening() {
  return (
    <dl className="grid grid-cols-[auto_1fr] split:flex">
      {OPENING.parts.map(({ short, means }, i) => (
        <div key={short} className="max-split:last:col-span-2">
          <dt
            className={`bg-note pt-3 pr-[0.55em] pb-2 font-mono text-shorthand font-semibold whitespace-nowrap split:pr-[0.62em] ${PANEL[i]}`}
          >
            {short}
          </dt>
          <dd className={`${i === 1 ? "" : "max-split:pl-(--side)"} ${i === 0 ? "split:pl-(--side)" : ""}`}>
            <span aria-hidden className="join" style={{ "--turn": i } as React.CSSProperties} />
            <span className="block pt-1 pb-3 pr-[min(0.75rem,3.2vw)] text-plain font-semibold min-[20rem]:whitespace-nowrap split:pb-0">{means}</span>
          </dd>
        </div>
      ))}
    </dl>
  )
}
