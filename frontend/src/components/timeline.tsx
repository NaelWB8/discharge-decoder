import type { ReactNode } from "react"

import { AddFollowUp, AddMedicine } from "@/components/reminders"
import type { Note, Reading } from "@/lib/api"
import { NO_DISCHARGE_DATE, toDemo, toTimeline, type Entry } from "@/lib/entries"
import { formatDay } from "@/lib/format"

type Props = {
  note: Note | undefined
  reading: Reading | null
  failed: boolean
  /** The page can show two of these, so each has its own address and title. */
  id?: string
  title?: string
}

/** Shape: one line running down the margin through time. Solid leads to a date, dashed means the note gives none. */
export function Timeline({ note, reading, failed, id = "next", title = "Next steps, in order" }: Props) {
  const steps = note && reading ? toTimeline(toDemo(note, reading), reading) : null

  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-0 border-t-2 border-foreground py-14 split:py-20">
      <div className="px-side">
        <h2 id={`${id}-title`} className="text-section text-balance">{title}</h2>
        <p className="mt-3 max-w-[62ch] text-lg text-pretty">
          {steps
            ? "Code sorts the lines above and works out the dates. It adds no advice of its own."
            : failed
              ? "There are no steps to show, because the note couldn't be read. Go by the original note."
              : "The steps appear here once the note has been read."}
        </p>
        {steps && !reading?.discharged && <p className="mt-3 max-w-[62ch] text-lg font-semibold text-pretty">{NO_DISCHARGE_DATE}</p>}
        {steps && (
          <p className="mt-3 max-w-[62ch] text-lg text-pretty">
            You can add follow-up dates and regular medicines to Google Calendar. It opens in a new tab with the event filled
            in, including the note's own line. Nothing is saved until you press Save there. A medicine whose sentence was
            blocked can't be added.
          </p>
        )}
      </div>

      {steps && (
        <>
          {steps.skipped.length > 0 && (
            <div className="copy relative isolate mt-10 py-6">
              <span aria-hidden className="absolute inset-x-[calc(var(--side)-var(--out))] inset-y-0 -z-10 rounded-panel bg-blocked-bg" />
              <div className="px-side split:pr-8">
                <h3 className="text-2xl leading-[1.3] font-bold text-blocked">Skipped by the AI</h3>
              </div>
              <div className="px-side pt-2 split:col-start-3 split:pt-0 split:pl-8">
                <p>These aren't in the steps below. The note's own words:</p>
                <ul className="mt-2 space-y-1 font-mono text-[1.375rem] leading-[1.45]">
                  {steps.skipped.map((e) => <li key={e.key}>{e.source}</li>)}
                </ul>
              </div>
            </div>
          )}

          <ol className="mt-10 split:mt-12">
            <Stop title="Now" next={steps.dated.length ? (steps.dated[0].date ? "solid" : "dashed") : "none"} solid>
              {steps.now.length ? (
                <ul className="space-y-8">
                  {steps.now.map((e) => (
                    // The note's id starts the boxes afresh when another note is chosen.
                    <li key={`${note?.id}-${e.key}`}>
                      <Step entry={e} />
                      <AddMedicine entry={e} discharged={reading?.discharged ?? null} />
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
                  <AddFollowUp entry={e} />
                  {e.timing === "unclear" && <p className="mt-2 text-soft">Check the timing in the original note.</p>}
                </Stop>
              )
            })}
          </ol>

          {/* These have no place in time, so they sit off the line. */}
          <Aside title="Get help if" help>
            {steps.help.length ? steps.help.map((e) => <Step key={e.key} entry={e} />) : (
              <p className="text-soft">No warning signs found.</p>
            )}
          </Aside>
          {steps.missing.length > 0 && (
            <Aside title="Missing">
              <ul className="space-y-1 text-lg">
                {steps.missing.map((m) => <li key={m}>{m}</li>)}
              </ul>
            </Aside>
          )}
        </>
      )}
    </section>
  )
}

function Aside({ title, help = false, children }: { title: string; help?: boolean; children: ReactNode }) {
  return (
    <div className="mt-10 px-side">
      <div className={`grid grid-cols-1 gap-y-3 border-t-[3px] pt-5 split:grid-cols-[var(--inner)] ${help ? "border-blocked" : "border-foreground"}`}>
        <h3 className={`text-2xl leading-[1.3] font-bold ${help ? "text-blocked" : ""}`}>{title}</h3>
        <div className="space-y-4 split:col-start-3 split:pl-8">{children}</div>
      </div>
    </div>
  )
}

const RAIL = { solid: "border-solid border-foreground", dashed: "border-dashed border-foreground", none: "border-transparent" }

type StopProps = { title: ReactNode; next: keyof typeof RAIL; solid: boolean; children: ReactNode }

function Stop({ title, next, solid, children }: StopProps) {
  return (
    <li className="copy relative max-split:pl-10">
      <h3 className="px-side text-2xl leading-[1.3] font-bold split:pr-8 split:text-plain">{title}</h3>
      <div aria-hidden className="max-split:absolute max-split:inset-y-0 max-split:left-(--side) split:relative">
        <span className={`rail absolute top-4 -bottom-4 left-[8.5px] border-l-[3px] split:left-1/2 split:-translate-x-1/2 ${RAIL[next]}`} />
        <span
          className={`absolute top-1.5 left-0 size-5 rounded-full border-[3px] border-foreground split:left-1/2 split:-translate-x-1/2 ${solid ? "bg-foreground" : "bg-paper"}`}
        />
      </div>
      <div className="px-side pt-3 pb-12 split:pt-0 split:pl-8">{children}</div>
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
