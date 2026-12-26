import { OPENING } from "@/lib/examples"

/** The shorthand from the sample note, one large card each, with its meaning underneath. */
export function Opening() {
  return (
    <dl className="grid grid-cols-1 gap-4 px-side min-[40rem]:grid-cols-[1fr_1.35fr_1.7fr] split:gap-5 min-[72rem]:grid-cols-3">
      {OPENING.parts.map(({ short, means }) => (
        <div key={short} className="card-note rounded-panel px-6 py-6 split:px-8 split:py-8">
          <dt className="font-mono text-shorthand min-[40rem]:whitespace-nowrap">{short}</dt>
          <dd className="mt-3 text-2xl leading-[1.3] font-semibold split:mt-5">{means}</dd>
        </div>
      ))}
    </dl>
  )
}
