import { useState, type ReactNode } from "react"

import { DetailsSheet } from "@/components/details-sheet"
import { Marked } from "@/components/marked"
import type { Note, Reading } from "@/lib/api"
import { noSource, toDemo, type Entry } from "@/lib/entries"
import { explainProblems, matchShorthand } from "@/lib/evidence"
import { formatDay } from "@/lib/format"

type Props = {
  note: Note | undefined
  reading: Reading | null
  /** What is happening now. Stays mounted, so screen readers hear it change. */
  status: ReactNode
}

/** The note on the left, plain language on the right, joined line by line. */
export function Demo({ note, reading, status }: Props) {
  const [linked, setLinked] = useState<string | null>(null)
  const [selected, setSelected] = useState<Entry | null>(null)
  const [open, setOpen] = useState(false)

  const demo = note && reading ? toDemo(note, reading) : null
  const lit = open ? selected?.key : linked
  const unlink = (key: string) => setLinked((now) => (now === key ? null : now))

  return (
    <div>
      <Pair
        // On phones the results come first, and the patient's details move to the end of the note.
        className={demo ? "max-split:[&>:first-child]:hidden" : "max-split:[&>:last-child]:order-first"}
        left={
          note && (
            <>
              <h2 className="mb-1 font-[650]">Original note</h2>
              {(demo?.rest ?? note.lines).map((line, i) => (
                <p key={i} className="font-mono leading-[1.6] text-soft">{line}</p>
              ))}
            </>
          )
        }
        right={status}
      />

      {demo?.groups.map((group, g) => (
        <section key={group.title} aria-labelledby={`group-${g}`} className="border-t">
          <div className="grid grid-cols-1 split:grid-cols-[var(--seam)_minmax(0,1fr)]">
            <h2
              id={`group-${g}`}
              className={`bg-note px-side pt-4 text-lg font-[680] split:pt-5 split:pr-8 ${group.help ? "text-blocked" : ""}`}
            >
              {group.title}
            </h2>
            <div className="bg-paper max-split:hidden split:pt-5 split:pl-8">
              {g === 0 && <p className="font-[650]">In plain language</p>}
            </div>
          </div>

          {group.entries.map((entry, i) => (
            <Line
              key={entry.key}
              entry={entry}
              lit={lit === entry.key}
              // One follow-up: say what it's missing right there.
              missing={group.entries.length === 1 && i === 0 ? group.missing : []}
              onLink={() => setLinked(entry.key)}
              onUnlink={() => unlink(entry.key)}
              onSelect={() => {
                setSelected(entry)
                setOpen(true)
              }}
            />
          ))}
          {group.entries.length !== 1 && group.missing.length > 0 && (
            <Pair left={null} right={<Missing items={group.missing} />} />
          )}
        </section>
      ))}

      {demo && (
        <div className="border-t bg-note px-side py-4 split:hidden">
          <h2 className="font-[650]">The rest of the note</h2>
          <p className="mb-2 text-soft">The AI doesn't explain these lines.</p>
          {demo.rest.map((line, i) => <p key={i} className="font-mono leading-[1.6] text-soft">{line}</p>)}
        </div>
      )}

      <DetailsSheet entry={selected} model={reading?.model ?? "the AI"} open={open} onClose={() => setOpen(false)} />
    </div>
  )
}

function Pair({ left, right, className = "", tone = "bg-paper" }: { left: ReactNode; right: ReactNode; className?: string; tone?: string }) {
  return (
    <div className={`grid grid-cols-1 split:grid-cols-[var(--seam)_minmax(0,1fr)] ${className}`}>
      <div className="bg-note py-3 pr-(--side) pl-(--side) empty:max-split:hidden split:py-5 split:pr-8">{left}</div>
      <div className={`py-4 pr-(--side) pl-(--side) split:py-5 split:pl-8 ${tone}`}>{right}</div>
    </div>
  )
}

const Missing = ({ items }: { items: string[] }) => items.map((m) => <p key={m} className="mt-2 max-w-[58ch] text-soft">{m}</p>)

type LineProps = {
  entry: Entry
  lit: boolean
  missing: string[]
  onLink: () => void
  onUnlink: () => void
  onSelect: () => void
}

function Line({ entry, lit, missing, onLink, onUnlink, onSelect }: LineProps) {
  const passed = entry.status === "passed"
  const why = explainProblems(entry.problems)
  const shorthand = passed && entry.plain ? matchShorthand(entry.source, entry.plain) : null
  const tone = passed ? (lit ? "bg-linked" : "bg-paper") : "bg-blocked-bg"

  return (
    // Hover is for a mouse. A tap on either side links the two as well, and the button does it for the keyboard.
    <div
      onPointerEnter={(e) => e.pointerType === "mouse" && onLink()}
      onPointerLeave={(e) => e.pointerType === "mouse" && onUnlink()}
      onClick={onLink}
      data-linked={lit || undefined}
    >
      <Pair
        tone={tone}
        left={
          entry.source ? (
            <p className="font-mono leading-[1.6]">
              <span className={lit ? "mark-line" : ""}>
                {shorthand ? (
                  <Marked text={entry.source} find={shorthand.inNote} className="same" />
                ) : (
                  <Marked text={entry.source} find={why.inNote} className={lit ? "mark-key" : "mark"} />
                )}
              </span>
            </p>
          ) : (
            <p>{noSource(entry)}</p>
          )
        }
        right={
          <>
            <button
              type="button"
              aria-haspopup="dialog"
              onFocus={onLink}
              onBlur={onUnlink}
              onClick={onSelect}
              className="group flex w-full cursor-pointer flex-col items-start justify-between gap-x-6 gap-y-3 text-left outline-offset-8 split:flex-row"
            >
              {passed ? (
                <span className="max-w-[34ch] text-plain font-medium text-pretty">
                  {entry.planted && <span className="block text-base">Planted mistake, not written by the AI:</span>}
                  <Marked text={entry.plain ?? ""} find={shorthand?.inSentence ?? []} className="same" />
                </span>
              ) : (
                <span className="max-w-[46ch]">
                  <span className="block font-[650] text-blocked">
                    {entry.status === "skipped"
                      ? "Skipped by the AI. The note's own words:"
                      : `${entry.planted ? "Planted mistake blocked." : "Blocked."} ${entry.source ? "The note's own words:" : "Check the original note."}`}
                  </span>
                  <span className="mt-1 block font-mono text-lg">{entry.source}</span>
                </span>
              )}{" "}
              <span
                className={`flex min-h-11 shrink-0 items-center rounded-md border border-primary px-3 font-[550] group-hover:bg-primary group-hover:text-paper ${lit ? "bg-primary text-paper" : "bg-paper text-primary"}`}
              >
                Details
              </span>
            </button>

            {entry.date && (
              <p className="mt-4 split:mt-2">
                <span className="mark font-[650]">{formatDay(entry.date)}</span>
                <span className="mt-1 block max-w-[58ch] text-soft">
                  Counted by code from the discharge date. Confirm the day with your clinic.
                </span>
              </p>
            )}
            {entry.timing === "unclear" && (
              <p className="mt-2 max-w-[58ch] text-soft">
                Check the timing in the original note. The app can't turn it into one date.
              </p>
            )}
            {entry.status === "blocked" && (
              <>
                <p className="mt-4 max-w-[58ch] split:mt-2">{why.reasons.join(" ")}</p>
                <p className="mt-2 max-w-[58ch] text-soft">
                  {entry.planted ? "Planted mistake, not written by the AI: " : "The AI wrote: "}
                  <s className="decoration-blocked">{entry.plain}</s>
                </p>
              </>
            )}
            <Missing items={missing} />
          </>
        }
      />
    </div>
  )
}
