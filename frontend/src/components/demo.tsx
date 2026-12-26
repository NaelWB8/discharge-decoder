import { useState } from "react"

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

/** One light card: the note on the left, plain language on the right, and code's verdict for each line between them. */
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
    <div className="px-side print:px-0">
      <div className="card quiet-others px-4 py-6 split:px-8 split:py-9 print:border-0 print:p-0">
        {groups.map((group, g) => (
          <section key={group.title} aria-labelledby={`group-${g}`} className={g ? "mt-10 split:mt-12" : ""}>
            <div className="line-grid items-end print:break-after-avoid">
              <p className="label max-split:hidden">{g === 0 && "Original note"}</p>
              <h2 id={`group-${g}`} className={`card-title max-split:px-1 split:col-start-3 split:pl-2 ${group.help ? "text-blocked" : ""}`}>{group.title}</h2>
            </div>

            {group.entries.map((entry, i) => (
              <Line
                key={entry.key}
                id={`line-${entry.key}`}
                first={entry.key === problem}
                entry={entry}
                veiled={order.indexOf(entry.key) >= shown}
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
              <div className="line-grid"><div className="max-split:px-1 split:col-start-3 split:pl-2"><Missing items={group.missing} /></div></div>
            )}
          </section>
        ))}

        <section className="mt-10 split:mt-12">
          <div className="line-grid items-start gap-y-3">
            {problemsOnly ? <div className="max-split:hidden" /> : <div className="card-note px-5 py-4 max-split:order-last"><NoteLines lines={demo.rest} /></div>}
            <div className="max-split:px-1 split:col-start-3 split:pl-2">
              <h2 className="card-title">{problemsOnly ? "Hidden" : "The rest of the note"}</h2>
              <p className="mt-1 max-w-[36rem] text-small text-pretty text-soft">
                {problemsOnly
                  ? `${passed} ${passed === 1 ? "line" : "lines"} that passed, and the rest of the note. Choose "All lines" to see everything.`
                  : "The AI explains medicines, follow-ups and warning signs. It doesn't explain these lines."}
              </p>
            </div>
          </div>
        </section>
      </div>

      <DetailsSheet entry={selected} model={reading.model} open={open} onClose={() => setOpen(false)} />
    </div>
  )
}

const problems = (groups: Group[]) =>
  groups.map((g) => ({ ...g, entries: g.entries.filter((e) => e.status !== "passed"), missing: [] })).filter((g) => g.entries.length)

export const NoteLines = ({ lines }: { lines: string[] }) =>
  lines.map((line, i) => <p key={i} className="font-mono text-small leading-[1.6] text-soft">{line}</p>)

const Missing = ({ items }: { items: string[] }) => items.map((m) => <p key={m} className="mt-2 max-w-[36rem] text-small text-soft">{m}</p>)

type LineProps = {
  id: string
  first: boolean
  entry: Entry
  veiled: boolean
  lit: boolean
  missing: string[]
  onLink: () => void
  onUnlink: () => void
  onSelect: () => void
}

function Line({ id, first, entry, veiled, lit, missing, onLink, onUnlink, onSelect }: LineProps) {
  const passed = entry.status === "passed"
  const why = explainProblems(entry.problems)
  const words = passed && entry.plain ? linkWords(entry.source, entry.plain, entry.name) : null
  // One pair of words picked out inside the line. It goes when the line is left.
  const [picked, setPicked] = useState<number | null>(null)
  const word = lit ? picked : null
  const hidden = veiled ? "invisible" : ""

  return (
    // Hover is for a mouse. A tap on either side links the two as well, and the button does it for the keyboard.
    <div
      data-line
      onPointerEnter={(e) => e.pointerType === "mouse" && onLink()}
      onPointerLeave={(e) => {
        if (e.pointerType !== "mouse") return
        setPicked(null)
        onUnlink()
      }}
      onClick={onLink}
      data-linked={lit || undefined}
      data-guide={first ? "problem" : undefined}
      className="line-grid mt-7 rounded-box split:mt-4 print:break-inside-avoid"
    >
      {entry.source ? (
        <div className={`card-note px-5 py-4 ${lit ? "border-join" : ""}`}>
          <p className="font-mono text-small leading-[1.6]">
            <span className={lit && word === null ? "mark-line" : ""}>
              {words ? (
                <Linked pieces={words.note} picked={word} onPick={setPicked} side="note" />
              ) : (
                <Marked text={entry.source} find={veiled ? [] : why.inNote} className={lit ? "mark-key" : "mark"} />
              )}
            </span>
          </p>
        </div>
      ) : (
        <div className="max-split:hidden" />
      )}

      <Mark status={entry.status} className={`max-split:mt-3 max-split:px-1 split:self-center split:text-center ${hidden}`} />

      <div
        data-guide-panel={first || undefined}
        className={`grid grid-cols-1 content-center gap-x-6 min-[72rem]:grid-cols-[minmax(0,1fr)_auto] ${passed ? "max-split:px-1 split:py-3 split:pl-2" : "card-blocked px-5 py-4 max-split:mt-2 split:px-6 split:py-5"} ${hidden}`}
      >
        {/* The sentence opens the panel too. "Details" does the same for the keyboard, so the text stays plain text. */}
        <div id={id} onClick={onSelect} className="cursor-pointer">
          {passed ? (
            <p className="sentence max-w-[38rem]">
              {entry.planted && <span className="block text-small font-normal tracking-normal">Planted mistake, not written by the AI:</span>}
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
              <p className="mt-1 max-w-[38rem] font-mono text-[1.375rem] leading-[1.45]">{entry.source}</p>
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
          className={`flex min-h-11 cursor-pointer items-center justify-self-start rounded-md text-small font-semibold underline underline-offset-4 hover:decoration-[3px] max-[72rem]:order-last max-[72rem]:mt-1 min-[72rem]:min-h-9 min-[72rem]:self-start print:hidden ${lit ? "decoration-[3px]" : ""}`}
        >
          Details
        </button>

        <div className="min-[72rem]:col-span-2">
          {passed && !entry.source && <p className="mt-2 max-w-[36rem]">{noSource(entry)}</p>}
          {entry.date && (
            <p className="mt-2">
              <span className="mark tabular-nums">{formatDay(entry.date)}</span>
              <span className="mt-1.5 block max-w-[36rem] text-small text-soft">
                Counted by code from the discharge date. Confirm the day with your clinic.
              </span>
            </p>
          )}
          {entry.timing === "unclear" && (
            <p className="mt-2 max-w-[36rem] text-small text-soft">
              Check the timing in the original note. The app can't turn it into one date.
            </p>
          )}
          {entry.status === "blocked" && (
            <>
              <p className="mt-2 max-w-[36rem]">{why.reasons.join(" ")}</p>
              <p className="mt-2 max-w-[36rem] text-small text-soft">
                {entry.planted ? "Planted mistake, not written by the AI: " : "The AI wrote: "}
                <s className="decoration-blocked">{entry.plain}</s>
              </p>
            </>
          )}
          <Missing items={missing} />
        </div>
      </div>
    </div>
  )
}
