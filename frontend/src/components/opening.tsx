import { OPENING } from "@/lib/examples"

/**
 * The shorthand from the sample note, with each meaning directly underneath. The largest words on the page.
 * The dark stretch that runs down the joins once is the only motion that plays by itself.
 */
export function Opening() {
  return (
    <dl className="grid grid-cols-[auto_1fr] split:flex">
      {OPENING.parts.map(({ short, means }, i) => (
        <div key={short} className="max-split:last:col-span-2">
          <dt
            className={`bg-note pt-3 pr-[0.55em] pb-2 font-mono text-shorthand font-semibold whitespace-nowrap split:pr-[0.62em] ${i === 2 ? "split:pr-[0.4em]" : ""} ${
              i === 1 ? "" : "max-split:pl-(--side)"
            } ${i === 0 ? "split:pl-(--side)" : ""}`}
          >
            {short}
          </dt>
          <dd className={`${i === 1 ? "" : "max-split:pl-(--side)"} ${i === 0 ? "split:pl-(--side)" : ""}`}>
            <span aria-hidden className="join" style={{ "--turn": i } as React.CSSProperties} />
            <span className="block pt-1 pb-3 pr-3 text-plain font-semibold min-[20rem]:whitespace-nowrap split:pb-0">{means}</span>
          </dd>
        </div>
      ))}
    </dl>
  )
}
