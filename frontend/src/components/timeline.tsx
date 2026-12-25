import type { ReactNode } from "react"

import type { Note, Reading } from "@/lib/api"
import { toDemo, toTimeline, type Entry } from "@/lib/entries"
import { formatDay } from "@/lib/format"

type Props = { note: Note | undefined; reading: Reading | null; failed: boolean }

/** Shape: one line running through time. Solid leads to a date, dashed means the note gives none. */
export function Timeline({ note, reading, failed }: Props) {
  const steps = note && reading ? toTimeline(toDemo(note, reading), reading) : null

  return (
    <section id="next" aria-labelledby="next-title" className="scroll-mt-0 border-t px-side py-14 split:py-20">
      <h2 id="next-title" className="text-section font-[630] text-balance">Next steps, in order</h2>
      <p className="mt-3 max-w-[62ch] text-lg text-pretty">
        {steps
          ? "Code sorts the lines above and works out the dates. It adds no advice of its own."
          : failed
            ? "There are no steps to show, because the note couldn't be read. Go by the original note."
            : "The steps appear here once the note has been read."}
      </p>

      {steps && (
        <>
          <ol className="mt-10 grid grid-cols-1 split:auto-cols-fr split:grid-flow-col split:grid-cols-none">
            <Stop
              title="Now"
              next={steps.dated.length ? (steps.dated[0].date ? "solid" : "dashed") : "none"}
              solid
            >
              {steps.now.length ? (
                <ul className="space-y-4">
                  {steps.now.map((e) => <li key={e.key}><Step entry={e} /></li>)}
                </ul>
              ) : (
                <p className="text-soft">No medicines found.</p>
              )}
            </Stop>
            {steps.dated.map((e, i) => {
              const after = steps.dated[i + 1]
              return (
                <Stop
                  key={e.key}
                  title={
                    e.date ? <span className="mark">{formatDay(e.date)}</span>
                      : e.timing === "unclear" ? "Timing not clear" : "No date given"
                  }
                  next={after ? (after.date ? "solid" : "dashed") : "none"}
                  solid={Boolean(e.date)}
                >
                  <Step entry={e} />
                  {e.date && <p className="mt-2 text-soft">Counted by code. Confirm the day with your clinic.</p>}
                  {e.timing === "unclear" && <p className="mt-2 text-soft">Check the timing in the original note.</p>}
                </Stop>
              )
            })}
          </ol>

          <div className="mt-4 border-t-[3px] border-blocked pt-5 split:mt-8">
            <h3 className="text-lg font-[680] text-blocked">Get help if</h3>
            <div className="mt-3 max-w-[62ch] space-y-4">
              {steps.help.length ? steps.help.map((e) => <Step key={e.key} entry={e} />) : (
                <p className="text-soft">No warning signs found.</p>
              )}
            </div>
          </div>

          {(steps.missing.length > 0 || steps.skipped.length > 0) && (
            <div className="mt-10 grid gap-x-16 gap-y-8 split:grid-cols-2">
              {steps.missing.length > 0 && (
                <div>
                  <h3 className="text-lg font-[680]">Missing</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5">
                    {steps.missing.map((m) => <li key={m}>{m}</li>)}
                  </ul>
                </div>
              )}
              {steps.skipped.length > 0 && (
                <div>
                  <h3 className="text-lg font-[680]">Not placed on the line</h3>
                  <p className="mt-2">The AI skipped these, so check them in the original note.</p>
                  <ul className="mt-2 space-y-1 font-mono">
                    {steps.skipped.map((e) => <li key={e.key}>{e.source}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </section>
  )
}

const RAIL = { solid: "border-solid border-foreground", dashed: "border-dashed border-foreground", none: "border-transparent" }

type StopProps = { title: ReactNode; next: keyof typeof RAIL; solid: boolean; children: ReactNode }

function Stop({ title, next, solid, children }: StopProps) {
  return (
    <li
      className={`relative ml-2 border-l-[3px] pb-8 pl-7 split:ml-0 split:border-t-[3px] split:border-l-0 split:pt-7 split:pr-10 split:pb-0 split:pl-0 ${RAIL[next]}`}
    >
      <span
        aria-hidden
        className={`absolute top-0 -left-[11.5px] size-5 rounded-full border-[3px] border-foreground split:-top-[11.5px] split:left-0 ${solid ? "bg-foreground" : "bg-background"}`}
      />
      <h3 className="text-lg leading-5 font-[680] split:leading-[1.4]">{title}</h3>
      <div className="mt-3 max-w-[44ch]">{children}</div>
    </li>
  )
}

/** A blocked step shows the note's own words. The wrong sentence isn't repeated here. */
function Step({ entry }: { entry: Entry }) {
  if (entry.status === "passed") {
    return (
      <p className="font-[550] text-pretty">
        {entry.planted && "Planted mistake, not written by the AI: "}
        {entry.plain}
      </p>
    )
  }
  return (
    <div>
      <p className="font-[650] text-blocked">
        {entry.planted ? "Planted mistake blocked." : "Blocked."}{" "}
        {entry.source ? "The note's own words:" : "Check the original note."}
      </p>
      {entry.source && <p className="mt-1 font-mono">{entry.source}</p>}
    </div>
  )
}
