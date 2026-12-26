import { useState, type ReactNode } from "react"

import { DetailsSheet } from "@/components/details-sheet"
import { Linked } from "@/components/linked"
import { Mark } from "@/components/mark"
import { Marked } from "@/components/marked"
import type { Note, Reading } from "@/lib/api"
import { noSource, toDemo, type Entry, type Group } from "@/lib/entries"
import { explainProblems, linkWords } from "@/lib/evidence"
import { formatDay } from "@/lib/format"

type Props = {
  note: Note
  reading: Reading
  /** How many verdicts to show so far. The rest keep their place, so nothing moves when they appear. */
  shown?: number
  /** Leave out the lines that passed. */
  problemsOnly?: boolean
}

/** The first line is drawn as the columns open, and each one after it starts a little later. */
const FIRST_MS = 300
const NEXT_MS = 80

/** The note on the left, plain language on the right, and code's mark for each line in the margin between them. */
export function Demo({ note, reading, shown = Infinity, problemsOnly = false }: Props) {
  const [linked, setLinked] = useState<string | null>(null)
  const [selected, setSelected] = useState<Entry | null>(null)
  const [open, setOpen] = useState(false)

  const demo = toDemo(note, reading)
  const all = demo.groups.flatMap((g) => g.entries)
  const groups = problemsOnly ? problems(demo.groups) : demo.groups
  const passed = all.filter((e) => e.status === "passed").length
  const order = groups.flatMap((group) => group.entries.map((entry) => entry.key))
  /** The guide points at the first line that needs a closer look. */
  const problem = all.find((e) => e.status !== "passed")?.key
  const lit = open ? selected?.key : linked
  const unlink = (key: string) => setLinked((now) => (now === key ? null : now))

  return (
    <div className="pb-4 split:pb-6">
      {groups.map((group, g) => (
        <section key={group.title} aria-labelledby={`group-${g}`}>
          {/* The note is one unbroken sheet, so our own headings go on the plain side. */}
          <div className="copy print:break-after-avoid">
            <div className={`${NOTE} pt-5 text-soft max-split:hidden ${g === 0 ? "split:rounded-t-panel" : ""}`}>{g === 0 && "Original note"}</div>
            <div className="max-split:hidden" />
            <h2
              id={`group-${g}`}
              className={`border-t-2 border-foreground px-side py-3 text-2xl leading-[1.3] font-bold split:mr-(--side) split:ml-8 split:px-0 split:pb-2 ${g === 0 ? "split:border-t-0" : ""} ${group.help ? "text-blocked" : ""}`}
            >
              {group.title}
            </h2>
          </div>

          {group.entries.map((entry, i) => (
            <Line
              key={entry.key}
              id={`line-${entry.key}`}
              first={entry.key === problem}
              entry={entry}
              veiled={order.indexOf(entry.key) >= shown}
              // A line that appears by itself is drawn at once.
              draw={shown !== Infinity ? { wait: 0, land: 450 } : { wait: FIRST_MS + order.indexOf(entry.key) * NEXT_MS, land: FIRST_MS + order.length * NEXT_MS + 400 }}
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
            <Row note={null} plain={<Missing items={group.missing} />} />
          )}
        </section>
      ))}

        <div className="copy">
          <div className={`${NOTE} py-4 split:rounded-b-panel split:py-6`}>{!problemsOnly && <NoteLines lines={demo.rest} />}</div>
          <div className="max-split:hidden" />
          <div className="max-split:order-first max-split:border-t-2 max-split:border-foreground max-split:px-side max-split:py-3 split:mr-(--side) split:ml-8 split:pt-6">
            <div className="split:border-t-2 split:border-foreground split:pt-3">
              <h2 className="text-2xl leading-[1.3] font-bold">{problemsOnly ? "Hidden" : "The rest of the note"}</h2>
              <p className="mt-1 max-w-[58ch] text-soft text-pretty">
                {problemsOnly
                  ? `${passed} ${passed === 1 ? "line" : "lines"} that passed, and the rest of the note. Choose "All lines" to see everything.`
                  : "The AI explains medicines, follow-ups and warning signs. It doesn't explain these lines."}
              </p>
            </div>
          </div>
        </div>


      <DetailsSheet entry={selected} model={reading.model} open={open} onClose={() => setOpen(false)} />
    </div>
  )
}

const problems = (groups: Group[]) =>
  groups.map((g) => ({ ...g, entries: g.entries.filter((e) => e.status !== "passed"), missing: [] })).filter((g) => g.entries.length)

export const NoteLines = ({ lines }: { lines: string[] }) =>
  lines.map((line, i) => <p key={i} className="font-mono leading-[1.6] text-soft">{line}</p>)

/** Behind the note's words: one panel per line on phones, one unbroken sheet on wide screens. */
const NOTE = "panel bg-note max-split:rounded-box split:mr-0 split:pr-8"

type RowProps = { note: ReactNode; mark?: ReactNode; plain: ReactNode; tone?: string; veiled?: boolean; guide?: boolean }

function Row({ note, mark, plain, tone = "", veiled = false, guide }: RowProps) {
  return (
    <div className="copy">
      <div className={`${NOTE} py-4 empty:max-split:hidden split:py-6`}>{note}</div>
      {/* The key starts the drawing when the verdict appears, not before. */}
      {mark ? <div key={String(veiled)} className={veiled ? "invisible" : "contents"}>{mark}</div> : <div className="max-split:hidden" />}
      <div data-guide-panel={guide || undefined} className={`px-side py-4 split:panel split:my-2 split:ml-0 split:rounded-panel split:py-5 split:pl-8 ${tone} ${veiled ? "invisible" : ""}`}>{plain}</div>
    </div>
  )
}

const Missing = ({ items }: { items: string[] }) => items.map((m) => <p key={m} className="mt-2 max-w-[58ch] text-soft">{m}</p>)

type LineProps = {
  id: string
  first: boolean
  entry: Entry
  veiled: boolean
  draw: { wait: number; land: number }
  lit: boolean
  missing: string[]
  onLink: () => void
  onUnlink: () => void
  onSelect: () => void
}

function Line({ id, first, entry, veiled, draw, lit, missing, onLink, onUnlink, onSelect }: LineProps) {
  const passed = entry.status === "passed"
  const why = explainProblems(entry.problems)
  const words = passed && entry.plain ? linkWords(entry.source, entry.plain, entry.name) : null
  // One pair of words picked out inside the line. It goes when the line is left.
  const [picked, setPicked] = useState<number | null>(null)
  const word = lit ? picked : null
  const tone = passed ? (lit ? "bg-linked" : "") : "bg-blocked-bg"

  return (
    // Hover is for a mouse. A tap on either side links the two as well, and the button does it for the keyboard.
    <div
      onPointerEnter={(e) => e.pointerType === "mouse" && onLink()}
      onPointerLeave={(e) => {
        if (e.pointerType !== "mouse") return
        setPicked(null)
        onUnlink()
      }}
      onClick={onLink}
      data-linked={lit || undefined}
      data-guide={first ? "problem" : undefined}
      // On small screens the tint covers the status word too, and the bar runs down the edge.
      className={`print:break-inside-avoid ${passed ? "" : `max-split:mx-2 max-split:my-3 max-split:overflow-clip max-split:rounded-panel max-split:pt-2 ${veiled ? "max-split:border-transparent" : "max-split:border-blocked max-split:bg-blocked-bg"} ${entry.status === "blocked" ? "max-split:border-l-[12px]" : ""}`}`}
    >
      <Row
        tone={tone}
        veiled={veiled}
        guide={first}
        mark={<Mark status={entry.status} joined={Boolean(entry.source)} lit={lit} draw={draw} />}
        note={
          entry.source && (
            <p className="font-mono leading-[1.6]">
              <span className={lit && word === null ? "mark-line" : ""}>
                {words ? (
                  <Linked pieces={words.note} picked={word} onPick={setPicked} side="note" />
                ) : (
                  <Marked text={entry.source} find={veiled ? [] : why.inNote} className={lit ? "mark-key" : "mark"} />
                )}
              </span>
            </p>
          )
        }
        plain={
          <div className="grid grid-cols-1 gap-x-6 min-[72rem]:grid-cols-[minmax(0,1fr)_auto]">
            {/* The sentence opens the panel too. "Details" does the same for the keyboard, so the text stays plain text. */}
            <div id={id} onClick={onSelect} className="cursor-pointer">
              {passed ? (
                <p className="max-w-[36ch] text-plain font-medium text-pretty">
                  {entry.planted && <span className="block text-base">Planted mistake, not written by the AI:</span>}
                  {words && (
                    <Linked
                      pieces={words.plain}
                      picked={word}
                      onPick={(link) => {
                        setPicked(link)
                        if (link !== null) onLink()
                      }}
                      side="plain"
                    />
                  )}
                </p>
              ) : (
                <>
                  <p className="font-bold">
                    {entry.status === "skipped" && "The AI wrote nothing for this line. "}
                    {/* The planted label stays with the wrong sentence, so it can't be read as describing these words. */}
                    {entry.source ? "The note's own words:" : `${noSource(entry)} Check the original note.`}
                  </p>
                  <p className="mt-1 max-w-[46ch] font-mono text-[1.375rem] leading-[1.45]">{entry.source}</p>
                </>
              )}
            </div>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-describedby={id}
              onFocus={onLink}
              onBlur={onUnlink}
              onClick={onSelect}
              className={`flex min-h-11 cursor-pointer print:hidden items-center justify-self-start font-semibold underline underline-offset-4 outline-offset-4 hover:decoration-[3px] max-[72rem]:order-last max-[72rem]:mt-1 min-[72rem]:min-h-9 min-[72rem]:self-start ${lit ? "decoration-[3px]" : ""}`}
            >
              Details
            </button>

            <div className="min-[72rem]:col-span-2">
              {passed && <Mark key={String(veiled)} status="passed" joined={Boolean(entry.source)} lit={lit} draw={draw} inline />}
              {passed && !entry.source && <p className="mt-2 max-w-[58ch]">{noSource(entry)}</p>}
            {entry.date && (
              <p className="mt-2">
                <span className="mark font-bold">{formatDay(entry.date)}</span>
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
                <p className="mt-2 max-w-[58ch]">{why.reasons.join(" ")}</p>
                <p className="mt-2 max-w-[58ch] text-soft">
                  {entry.planted ? "Planted mistake, not written by the AI: " : "The AI wrote: "}
                  <s className="decoration-blocked">{entry.plain}</s>
                </p>
              </>
            )}
            <Missing items={missing} />
            </div>
          </div>
        }
      />
    </div>
  )
}
