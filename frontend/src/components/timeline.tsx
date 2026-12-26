import type { ReactNode } from "react"

import { AddFollowUp, AddMedicine } from "@/components/reminders"
import { Button } from "@/components/ui/button"
import type { Note, Reading } from "@/lib/api"
import { NO_DISCHARGE_DATE, toAsk, toDemo, toTimeline, type Entry } from "@/lib/entries"
import { formatDay } from "@/lib/format"

type Props = { note: Note; reading: Reading; onBack: () => void; onAnother: () => void }

/** Step 4. Shape: when on the left, what to do on a card beside it, in order. The list of what to ask stays close by. */
export function Timeline({ note, reading, onBack, onAnother }: Props) {
  const demo = toDemo(note, reading)
  const steps = toTimeline(demo)
  const ask = toAsk(demo, reading)

  return (
    <div className="px-side print:px-0">
      <div className="mt-5 max-w-copy space-y-2 text-pretty">
        <p className="text-intro text-soft">Code sorts the lines and works out the dates. It adds no advice of its own.</p>
        {!reading.discharged && <p className="font-semibold">{NO_DISCHARGE_DATE}</p>}
      </div>

      <div className="mt-8 grid grid-cols-1 items-start gap-x-12 gap-y-12 split:mt-12 print:mt-6 print:gap-y-6 min-[72rem]:grid-cols-[minmax(0,1fr)_23rem]">
        <div>
          {steps.skipped.length > 0 && (
            <div className="mb-8 card-blocked rounded-panel px-6 py-6 split:px-7">
              <h2 className="card-title text-blocked">Skipped by the AI</h2>
              <p className="mt-1">These aren't in the steps below. The note's own words:</p>
              <ul className="mt-2 space-y-1 font-mono text-[1.375rem] leading-[1.45]">
                {steps.skipped.map((e) => <li key={e.key}>{e.source}</li>)}
              </ul>
            </div>
          )}

          <ol className="space-y-8 split:space-y-5 print:space-y-4">
            <Stop title="Now">
              {steps.now.length ? (
                <ul className="space-y-4">
                  {steps.now.map((e) => (
                    <li key={e.key}>
                      <Step entry={e}>
                        <div className="print:hidden"><AddMedicine entry={e} discharged={reading.discharged} /></div>
                      </Step>
                    </li>
                  ))}
                </ul>
              ) : <Nothing>No medicines found.</Nothing>}
            </Stop>
            {steps.dated.map((e) => (
              <Stop
                key={e.key}
                title={
                  e.date ? <span className="key-phrase tabular-nums">{formatDay(e.date)}</span>
                    : e.timing === "unclear" ? "Timing not clear" : "No date given"
                }
              >
                <Step entry={e}>
                  {e.date && <p className="mt-2 text-small text-soft">Counted by code. Confirm the day with your clinic.</p>}
                  <div className="print:hidden"><AddFollowUp entry={e} /></div>
                  {e.timing === "unclear" && <p className="mt-2 text-small text-soft">Check the timing in the original note.</p>}
                </Step>
              </Stop>
            ))}
            {/* These have no place in time, so they come last. */}
            <Stop title="Get help if">
              {steps.help.length ? steps.help.map((e) => <Step key={e.key} entry={e} />) : <Nothing>No warning signs found.</Nothing>}
            </Stop>
          </ol>
        </div>

        <div>
          <section data-guide="ask" aria-labelledby="ask-title" className="card px-6 py-6 print:break-inside-avoid split:px-7">
            <h2 id="ask-title" className="card-title">To ask about</h2>
            <p className="mt-1 text-small text-pretty text-soft">
              Made by code from what was blocked or skipped and what the note leaves out. Take it to your pharmacist or clinic.
            </p>
            {ask.lines.length + ask.missing.length > 0 ? (
              <ul className="mt-4 divide-y divide-(--note-edge) border-y border-(--note-edge)">
                {ask.lines.map((line) => (
                  <li key={line.key} className="py-3.5">
                    <b className="text-blocked">{line.status === "blocked" ? "Blocked" : "Skipped"}</b>
                    <p className={line.source ? "mt-0.5 font-mono text-small leading-[1.5]" : ""}>{line.source || "This sentence's quote isn't in the note. Check the original note."}</p>
                    {line.planted && <p className="mt-0.5 text-small text-soft">Here because of a planted mistake.</p>}
                  </li>
                ))}
                {ask.missing.map((text) => (
                  <li key={text} className="py-3.5"><b>Missing</b><p>{text}</p></li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-pretty">Nothing was blocked or skipped, and code found nothing missing. You can still ask about any line.</p>
            )}
            <Button variant="plain" className="mt-5 print:hidden" onClick={() => print()}>Print this page</Button>
          </section>
          <p className="mt-5 text-small text-pretty text-soft print:hidden">
            The calendar buttons open Google Calendar in a new tab with the event filled in, including the note's own line.
            Nothing is saved until you press Save there. A medicine whose sentence was blocked can't be added.
          </p>
        </div>
      </div>

      <div className="mt-12 flex flex-wrap gap-3 print:hidden">
        <Button variant="plain" onClick={onBack}>Back to the result</Button>
        <Button variant="plain" onClick={onAnother}>Try another note</Button>
      </div>
    </div>
  )
}

function Stop({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <li className="grid grid-cols-1 gap-x-6 gap-y-3 split:grid-cols-[11rem_minmax(0,1fr)] print:grid-cols-[10rem_minmax(0,1fr)]">
      <h2 className="card-title print:break-after-avoid split:pt-5 print:pt-5">{title}</h2>
      <div className="space-y-4">{children}</div>
    </li>
  )
}

const Nothing = ({ children }: { children: string }) => <p className="card px-6 py-5 text-soft split:px-7">{children}</p>

/** A blocked step shows the note's own words. The wrong sentence isn't repeated here. */
function Step({ entry, children }: { entry: Entry; children?: ReactNode }) {
  if (entry.status === "passed") {
    return (
      <div className="card px-6 py-5 print:break-inside-avoid split:px-7 split:py-6">
        {entry.planted && <p className="text-small">Planted mistake, not written by the AI:</p>}
        <p className="sentence max-w-[38rem]">{entry.plain}</p>
        {children}
      </div>
    )
  }
  return (
    <div className="card-blocked rounded-panel px-6 py-5 print:break-inside-avoid split:px-7 split:py-6">
      <p className="font-bold text-blocked">
        {entry.planted ? "A planted mistake was blocked here." : "The AI's sentence was blocked."}{" "}
        {!entry.source && "Its quote isn't in the note. Check the original note."}
      </p>
      {entry.source && <p className="mt-1">The note's own words:</p>}
      {entry.source && <p className="max-w-[38rem] font-mono text-[1.375rem] leading-[1.45]">{entry.source}</p>}
      {children}
    </div>
  )
}
