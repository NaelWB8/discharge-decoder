import type { ReactNode } from "react"

import { AddFollowUp, AddMedicine } from "@/components/reminders"
import { Button } from "@/components/ui/button"
import type { Note, Reading } from "@/lib/api"
import { NO_DISCHARGE_DATE, toAsk, toDemo, toTimeline, type Entry } from "@/lib/entries"
import { formatDay } from "@/lib/format"

type Props = { note: Note; reading: Reading; onBack: () => void; onAnother: () => void }

/**
 * Step 4. Shape: one line running down through time, with the list of what to ask beside it.
 * Solid leads to a date, dashed means the note gives none.
 */
export function Timeline({ note, reading, onBack, onAnother }: Props) {
  const demo = toDemo(note, reading)
  const steps = toTimeline(demo)
  const ask = toAsk(demo, reading)

  return (
    <div className="px-side print:px-0">
      <div className="mt-3 max-w-[72ch] space-y-1 text-pretty">
        <p className="text-lg">Code sorts the lines and works out the dates. It adds no advice of its own.</p>
        {!reading.discharged && <p className="text-lg font-semibold">{NO_DISCHARGE_DATE}</p>}
      </div>

      <div className="mt-7 grid grid-cols-1 items-start gap-x-14 gap-y-10 split:mt-9 split:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div>
          {steps.skipped.length > 0 && (
            <div className="mb-8 rounded-panel bg-blocked-bg px-6 py-5">
              <h2 className="text-2xl leading-[1.3] font-bold text-blocked">Skipped by the AI</h2>
              <p className="mt-1">These aren't in the steps below. The note's own words:</p>
              <ul className="mt-2 space-y-1 font-mono text-[1.375rem] leading-[1.45]">
                {steps.skipped.map((e) => <li key={e.key}>{e.source}</li>)}
              </ul>
            </div>
          )}

          <ol>
            <Stop title="Now" next={steps.dated.length ? (steps.dated[0].date ? "solid" : "dashed") : "none"} solid>
              {steps.now.length ? (
                <ul className="space-y-8">
                  {steps.now.map((e) => (
                    <li key={e.key}>
                      <Step entry={e} />
                      <div className="print:hidden"><AddMedicine entry={e} discharged={reading.discharged} /></div>
                    </li>
                  ))}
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
                  <div className="print:hidden"><AddFollowUp entry={e} /></div>
                  {e.timing === "unclear" && <p className="mt-2 text-soft">Check the timing in the original note.</p>}
                </Stop>
              )
            })}
          </ol>

          {/* These have no place in time, so they sit off the line. */}
          <div className="border-t-[3px] border-blocked pt-5 print:break-inside-avoid">
            <h2 className="text-2xl leading-[1.3] font-bold text-blocked">Get help if</h2>
            <div className="mt-3 space-y-4">
              {steps.help.length ? steps.help.map((e) => <Step key={e.key} entry={e} />) : (
                <p className="text-soft">No warning signs found.</p>
              )}
            </div>
          </div>
        </div>

        <div>
          <section data-guide="ask" aria-labelledby="ask-title" className="print:break-inside-avoid rounded-panel border-2 border-foreground px-6 py-5">
            <h2 id="ask-title" className="text-2xl leading-[1.3] font-bold">To ask about</h2>
            <p className="mt-1 text-soft text-pretty">
              Made by code from what was blocked or skipped and what the note leaves out. Take it to your pharmacist or clinic.
            </p>
            {ask.lines.length + ask.missing.length > 0 ? (
              <ul className="mt-4 divide-y divide-join border-y border-join">
                {ask.lines.map((line) => (
                  <li key={line.key} className="py-3.5">
                    <b className="text-blocked">{line.status === "blocked" ? "Blocked" : "Skipped"}</b>
                    <p className={line.source ? "font-mono leading-[1.5]" : ""}>{line.source || "This sentence's quote isn't in the note. Check the original note."}</p>
                    {line.planted && <p className="text-soft">Here because of a planted mistake.</p>}
                  </li>
                ))}
                {ask.missing.map((text) => (
                  <li key={text} className="py-3.5"><b>Missing</b><p>{text}</p></li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-pretty">Nothing was blocked or skipped, and code found nothing missing. You can still ask about any line.</p>
            )}
            <Button className="mt-5 print:hidden" onClick={() => print()}>Print this page</Button>
          </section>
          <p className="mt-5 text-soft text-pretty print:hidden">
            The calendar buttons open Google Calendar in a new tab with the event filled in, including the note's own line.
            Nothing is saved until you press Save there. A medicine whose sentence was blocked can't be added.
          </p>
        </div>
      </div>

      <div className="mt-10 flex flex-wrap gap-3 border-t-2 border-foreground pt-6 print:hidden">
        <Button variant="plain" onClick={onBack}>Back to the result</Button>
        <Button variant="plain" onClick={onAnother}>Try another note</Button>
      </div>
    </div>
  )
}

const RAIL = { solid: "border-solid border-foreground", dashed: "border-dashed border-foreground", none: "border-transparent" }

type StopProps = { title: ReactNode; next: keyof typeof RAIL; solid: boolean; children: ReactNode }

function Stop({ title, next, solid, children }: StopProps) {
  return (
    <li className="relative pb-10 pl-10 print:break-inside-avoid">
      <div aria-hidden className="absolute inset-y-0 left-0">
        <span className={`rail absolute top-4 -bottom-4 left-[8.5px] border-l-[3px] ${RAIL[next]}`} />
        <span className={`absolute top-1.5 left-0 size-5 rounded-full border-[3px] border-foreground ${solid ? "bg-foreground" : "bg-paper"}`} />
      </div>
      <h2 className="text-2xl leading-[1.3] font-bold">{title}</h2>
      <div className="pt-3">{children}</div>
    </li>
  )
}

/** A blocked step shows the note's own words. The wrong sentence isn't repeated here. */
function Step({ entry }: { entry: Entry }) {
  if (entry.status === "passed") {
    return (
      <p className="max-w-[44ch] text-plain font-medium text-pretty">
        {entry.planted && <span className="block text-base">Planted mistake, not written by the AI:</span>}
        {entry.plain}
      </p>
    )
  }
  return (
    <div className="bar-left [--bar-color:var(--blocked)] [--bar:12px]">
      <p className="font-bold text-blocked">
        {entry.planted ? "A planted mistake was blocked here." : "The AI's sentence was blocked."}{" "}
        {!entry.source && "Its quote isn't in the note. Check the original note."}
      </p>
      {entry.source && <p className="mt-1">The note's own words:</p>}
      {entry.source && <p className="max-w-[46ch] font-mono text-[1.375rem] leading-[1.45]">{entry.source}</p>}
    </div>
  )
}
