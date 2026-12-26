import NumberFlow from "@number-flow/react"
import { useEffect, useState } from "react"

import { Arrow } from "@/components/arrow"
import { OWN } from "@/components/choose"
import { Demo, NoteLines } from "@/components/demo"
import { wantsLessMotion } from "@/components/sweep"
import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { Run } from "@/LiveDemo"
import type { Note, Reading } from "@/lib/api"
import { count, isEmpty, NO_DISCHARGE_DATE, sayChanged } from "@/lib/entries"
import { sayHow } from "@/lib/progress"

/** The page title for this step. Screen readers get the final counts, never rolling digits. */
export function Title({ reading, still }: { reading: Reading; still: boolean }) {
  const { passed, blocked, skipped } = count(reading)
  if (isEmpty(reading)) return "Nothing to explain"
  return (
    <>
      <span className="sr-only">Result: {passed} passed, {blocked} blocked{skipped > 0 && `, ${skipped} skipped`}</span>
      <span aria-hidden>
        <Count value={passed} still={still} /> passed, <span className={blocked ? "text-blocked" : ""}><Count value={blocked} still={still} /> blocked</span>
        {skipped > 0 && <>, <span className="text-blocked"><Count value={skipped} still={still} /> skipped</span></>}
      </span>
    </>
  )
}

/** Rolls up from 0 once, when a new result is opened. */
function Count({ value, still }: { value: number; still: boolean }) {
  const [shown, setShown] = useState(still ? value : 0)
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(value))
    return () => cancelAnimationFrame(frame)
  }, [value])
  const timing = { duration: 300, easing: "ease-out" }
  return (
    <>
      <NumberFlow className="print:hidden" value={shown} spinTiming={timing} transformTiming={timing} opacityTiming={timing} />
      {/* Paper must never catch a number half-way. */}
      <span className="hidden print:inline">{value}</span>
    </>
  )
}

type Props = {
  run: Run
  note: Note
  reading: Reading
  sending: boolean
  onAgain: () => void
  onAnother: () => void
  onNext: () => void
}

/** Step 3. The note beside its plain version. */
export function Result({ run, note, reading, sending, onAgain, onAnother, onNext }: Props) {
  const n = count(reading)
  const total = n.passed + n.blocked + n.skipped
  const own = run.choice.noteId === OWN
  const [oneByOne] = useState(() => !run.seen && !wantsLessMotion())
  const shown = useOneByOne(oneByOne ? total : 0)
  const [problemsOnly, setProblemsOnly] = useState(false)

  const again = (
    <Button variant="plain" disabled={sending} focusableWhenDisabled onClick={onAgain}>Ask the AI again</Button>
  )

  if (isEmpty(reading)) {
    return (
      <div className="px-side">
        <p className="mt-3 max-w-[62ch] text-lg text-pretty">
          Gemini looked for medicines, follow-ups and warning signs in this text, and found none. If there are some, go by the note's own words.
        </p>
        <div className="mt-6 max-w-[60rem] rounded-panel bg-note px-6 py-5">
          <h2 className="mb-1 font-bold">Original note</h2>
          <NoteLines lines={note.lines} />
        </div>
        <div className="mt-6 flex flex-wrap gap-3"><Button onClick={onAnother}>Try another note</Button>{again}</div>
      </div>
    )
  }

  return (
    <>
      <div className="mt-3 mb-5 flex flex-wrap items-end justify-between gap-x-10 gap-y-5 px-side print:px-0">
        <div className="max-w-[72ch] space-y-1 text-pretty min-[72rem]:flex-1">
          {run.old && <p className="text-lg font-semibold">This is the last answer the app got for this note. Gemini didn't answer this time.</p>}
          {n.skipped > 0 && (
            <p className="text-lg font-semibold">
              The AI skipped {n.skipped} {n.skipped === 1 ? "line. It comes" : "lines. They come"} first below, in the note's own words.
            </p>
          )}
          {n.planted > 0 && (
            <p className="text-lg">
              {n.planted === 1 ? "1 sentence is a planted mistake" : `${n.planted} sentences are planted mistakes`}. This demo
              put {n.planted === 1 ? "it" : "them"} there. The AI didn't write {n.planted === 1 ? "it" : "them"}.
            </p>
          )}
          {!reading.discharged && (
            <p className="text-lg">{NO_DISCHARGE_DATE}{own && ' To get them, add a line such as "Discharge date: 2026-12-27".'}</p>
          )}
          <p className="text-soft">
            {note.title}{own ? "" : ", an invented note"}. Plain language written by {reading.model}.{" "}
            {!run.old && sayHow(run.progress)} {run.changed !== null && !run.old && sayChanged(run.changed)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          {n.blocked + n.skipped > 0 && (
            <ToggleGroup aria-label="Lines to show" value={[problemsOnly ? "problems" : "all"]} onValueChange={([v]) => v && setProblemsOnly(v === "problems")}>
              <ToggleGroupItem value="all">All lines</ToggleGroupItem>
              <ToggleGroupItem value="problems">{n.skipped > 0 ? "Blocked and skipped" : "Blocked only"}</ToggleGroupItem>
            </ToggleGroup>
          )}
          <Button variant="plain" onClick={() => print()}>Print</Button>
        </div>
      </div>

      <Demo note={note} reading={reading} shown={shown} problemsOnly={problemsOnly} />

      <div className="copy border-t-2 border-foreground py-6 text-soft">
        <div className="max-w-[64ch] space-y-2 px-side text-pretty split:col-start-3 split:pl-8">
          {oneByOne && <p className="print:hidden">The check was finished before the first line appeared. The lines came one by one so that you can follow them.</p>}
          <p className="print:hidden">Underlined words have a partner on the other side. Point at, tap or tab to one to see both.</p>
          <p>
            Code made the marks beside each line, not the AI. "Passed" means the quotes, numbers and words matched. It doesn't
            mean the sentence is safe to follow. The same words in a different order can still get through, so read the
            original line too.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-3 px-side print:hidden split:justify-end">
        {again}
        <Button variant="plain" onClick={onAnother}>Try another note</Button>
        <Button onClick={onNext} className="max-split:w-full max-split:justify-between">See next steps<Arrow /></Button>
      </div>
    </>
  )
}

/** Counts up to total, one line at a time. Every verdict is already in: this only makes them easier to follow. */
function useOneByOne(total: number) {
  const [shown, setShown] = useState(0)
  useEffect(() => {
    if (shown >= total) return
    const timer = setTimeout(() => setShown(shown + 1), shown ? Math.min(400, 4000 / total) : 600)
    return () => clearTimeout(timer)
  }, [shown, total])
  return shown >= total ? Infinity : shown
}
