import { useEffect, useRef, useState } from "react"

import { Arrow } from "@/components/arrow"
import { Demo } from "@/components/demo"
import { LiveSteps } from "@/components/live-steps"
import { wantsLessMotion } from "@/components/sweep"
import { Timeline } from "@/components/timeline"
import { Button } from "@/components/ui/button"
import { decodeNote, Refused, type Note, type Reading } from "@/lib/api"
import { count, NO_DISCHARGE_DATE, summary } from "@/lib/entries"
import { advance, say, START, type Progress } from "@/lib/progress"
import { useSlow } from "@/lib/use-slow"

/** The same as in own_note.py. test_own_note.py compares it, and the example below. */
const LIMIT = 1500
const EXAMPLE = `DISCHARGE SUMMARY (MADE-UP)
Discharge date: 2026-12-27
Dx: hives.
Meds:
- STOP naproxen.
- Cetirizine 10 mg PO nocte x 7 days.
F/u GP in 2 weeks.
Return to ED if SOB or facial swelling.`

const sayResult = (reading: Reading) =>
  count(reading).passed + count(reading).blocked
    ? summary(reading)
    : "Gemini found no instructions in this text, so there was nothing to check."

type Result = { note: Note; reading: Reading }

/**
 * Shape: one large note box, the five live steps, then the same result as the samples. The note goes to app.py, which sends it to Gemini.
 * It is never put in the address or saved, so refreshing the page clears it.
 */
export function OwnNote() {
  const [text, setText] = useState("")
  const [result, setResult] = useState<Result | null>(null)
  const [refused, setRefused] = useState("")
  /** What app.py has reported so far. Null before the first note. */
  const [progress, setProgress] = useState<Progress | null>(null)
  const [busy, setBusy] = useState(false)
  const [filled, setFilled] = useState("")
  const slow = useSlow(busy)
  const box = useRef<HTMLTextAreaElement>(null)
  const steps = useRef<HTMLDivElement>(null)
  const running = useRef<AbortController | null>(null)
  const runs = useRef(0)
  const over = text.length > LIMIT

  useEffect(() => () => running.current?.abort(), [])

  function reset() {
    running.current?.abort()
    running.current = null
    setBusy(false)
    setResult(null)
    setRefused("")
    setProgress(null)
    setFilled("")
  }

  function write(next: string, said = "") {
    setText(next)
    setRefused("")
    setFilled(said)
  }

  async function decode() {
    if (busy) return
    reset()
    const run = (running.current = new AbortController())
    const id = `own-${++runs.current}`
    setBusy(true)
    setProgress(START)
    requestAnimationFrame(() => steps.current?.scrollIntoView({ block: "nearest" }))
    try {
      await decodeNote(text, (update) => {
        if (run.signal.aborted) return
        if (update.stage === "done") setResult({ note: { id, title: "Your note", lines: update.lines ?? [] }, reading: update.reading })
        setProgress((p) => advance(p ?? START, update))
      }, run.signal)
    } catch (e) {
      if (run.signal.aborted) return
      if (e instanceof Refused) {
        setProgress(null) // it never set off
        setRefused(e.message)
        box.current?.focus()
      } else setProgress((p) => advance(p ?? START, { stage: "failed", error: (e as Error).message }))
    }
    setBusy(false)
  }

  function stop() {
    running.current?.abort()
    setBusy(false)
    setProgress((p) => p && { ...p, stopped: true })
    steps.current?.focus() // the button that was pressed is about to go
  }

  return (
    <section id="own" aria-labelledby="own-title" className="scroll-mt-0 border-t-2 border-foreground pt-14 split:pt-20">
      <form
        noValidate
        aria-labelledby="own-title"
        className="px-side pb-12"
        onSubmit={(e) => {
          e.preventDefault()
          void decode()
        }}
      >
        <h2 id="own-title" className="text-section font-bold text-balance">Decode your own note</h2>
        <p className="mt-3 max-w-[62ch] text-lg text-pretty">
          Type or paste a whole discharge note. Gemini rewrites it, then Python checks every sentence against it.
        </p>
        <div id="own-warning" className="mt-6 max-w-[66ch] space-y-1 border-l-4 border-foreground pl-4 text-lg">
          <p><strong>Use a made-up note.</strong> Don't enter real patient details.</p>
          <p>The text is sent to <strong>Google Gemini</strong>, and people at Google may read it. This app doesn't save it.</p>
          <p>This is not medical advice.</p>
        </div>

        <label htmlFor="own-note" className="mt-8 block text-lg font-bold">Your made-up note</label>
        <textarea
          id="own-note"
          ref={box}
          rows={9}
          value={text}
          onChange={(e) => write(e.target.value)}
          // No maxLength: it would cut a pasted note short without saying so.
          aria-invalid={Boolean(refused) || over || undefined}
          aria-describedby={`own-warning own-hint${refused ? " own-refused" : ""}`}
          // Nothing may keep the text or send it off to be corrected.
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          className={`mt-2 block w-full max-w-[60rem] resize-y border-2 bg-note px-4 py-3 font-mono leading-[1.6] split:px-5 split:py-4 ${refused || over ? "border-blocked" : "border-foreground"}`}
        />
        <p id="own-hint" className="mt-1.5 flex max-w-[60rem] flex-wrap justify-between gap-x-6 text-soft">
          <span>In English, one instruction on each line</span>
          <span className={`whitespace-nowrap ${over ? "font-bold text-blocked" : ""}`}>
            {text.length.toLocaleString("en-GB")} of {LIMIT.toLocaleString("en-GB")}
            <span className="sr-only"> characters used</span>
          </span>
        </p>
        {refused && <p id="own-refused" className="mt-2 max-w-[60rem] text-lg font-bold text-blocked">{refused}</p>}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={busy} focusableWhenDisabled className="max-split:w-full max-split:justify-between">
            {slow ? "Decoding…" : "Decode this note"}
            <Arrow />
          </Button>
          <Button variant="plain" onClick={() => write(EXAMPLE, "The box now holds a made-up example.")}>Fill in an example</Button>
          <Button
            variant="text"
            className="max-split:-ml-3"
            disabled={!text}
            focusableWhenDisabled
            onClick={() => {
              reset()
              write("")
              box.current?.focus()
            }}
          >
            Clear
          </Button>
        </div>
        <p role="status" className="sr-only">
          {filled || (result ? `Finished. ${sayResult(result.reading)}` : progress && say(progress))}
        </p>
        {/* Always mounted, so screen readers hear it change. */}
        <div role="alert">
          {refused && <p className="sr-only">{refused}</p>}
        </div>
      </form>

      <div ref={steps} tabIndex={-1} className="scroll-mb-6 -outline-offset-4">
        {progress && <LiveSteps key={runs.current} progress={progress} reading={result?.reading ?? null} />}
        {busy && (
          <div className="-mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 px-side pb-12">
            <Button variant="plain" onClick={stop}>Stop</Button>
            <p className="max-w-[52ch] text-soft">This can take over a minute when Gemini is busy. The app tries up to three models.</p>
          </div>
        )}
      </div>

      {result && <Decoded key={result.note.id} {...result} />}
    </section>
  )
}

/** The same note, margin and plain columns as the samples, then the same next steps. */
function Decoded({ note, reading }: Result) {
  const n = count(reading)
  const nothing = n.passed + n.blocked === 0
  const total = n.passed + n.blocked + n.skipped
  const shown = useOneByOne(total)

  return (
    <div>
      <div className="border-t-2 border-foreground px-side py-5">
        <h3 className="text-2xl leading-[1.3] font-bold">The result</h3>
        <p className="mt-1 text-lg font-semibold">{sayResult(reading)}</p>
        {!nothing && <p className="mt-1 text-lg">The check has already finished. The lines appear one by one so that you can follow them.</p>}
        {!nothing && !reading.discharged && (
          <p className="mt-1 text-lg">{NO_DISCHARGE_DATE} To get them, add a line such as "Discharge date: 2026-12-27".</p>
        )}
        {!nothing && (
          <p className="mt-1 max-w-[72ch] text-soft">
            Plain language written by {reading.model}. "Passed" means the numbers and words matched. It doesn't mean the
            sentence is safe to follow, so read your note's own line too.
          </p>
        )}
      </div>
      <Demo
        note={note}
        reading={nothing ? null : reading}
        waiting={
          <div className="max-w-[44ch]">
            <p className="text-plain font-semibold">Nothing to explain here.</p>
            <p className="mt-2 text-lg">
              Gemini looked for medicines, follow-ups and warning signs, and found none. If your note has some, go by its own words.
            </p>
          </div>
        }
        id="own-"
        shown={shown}
      />
      {!nothing && (
        <div className={shown < total ? "invisible" : ""}>
          <Timeline note={note} reading={reading} failed={false} id="own-next" title="Next steps for your note" />
        </div>
      )}
    </div>
  )
}

/** Counts up to total, one line at a time. Every verdict is already in: this only makes them easier to follow. */
function useOneByOne(total: number) {
  const [shown, setShown] = useState(() => (wantsLessMotion() ? total : 0))
  useEffect(() => {
    if (shown >= total) return
    const timer = setTimeout(() => setShown(shown + 1), shown ? Math.min(400, 4000 / total) : 1000)
    return () => clearTimeout(timer)
  }, [shown, total])
  return shown >= total ? Infinity : shown
}
