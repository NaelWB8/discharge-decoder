import { useEffect, useRef, useState } from "react"

import { Choose, OWN, type Choice } from "@/components/choose"
import { Guide, CARDS } from "@/components/guide"
import { Brand } from "@/components/logo"
import { LiveSteps } from "@/components/live-steps"
import { Result, Title } from "@/components/result"
import { Timeline } from "@/components/timeline"
import { Button } from "@/components/ui/button"
import { Arrow } from "@/components/arrow"
import { decodeNote, getNotes, readSample, Refused, type Note, type Reading, type Update } from "@/lib/api"
import { count, countChanged, isEmpty, summary } from "@/lib/entries"
import { advance, say, START, type Progress } from "@/lib/progress"

const FIRST_NOTE = "note-2-jargon" // the one with the most shorthand
const STEPS = ["Choose a note", "Decode", "Result", "Next steps"]

/** One press of "Decode this note". It keeps its own copy of the note, so changing the box doesn't change the result. */
export type Run = {
  n: number
  choice: Choice
  progress: Progress
  note: Note | undefined
  reading: Reading | null
  /** How many sentences differ from the last answer to the same note. Null if there was none. */
  changed: number | null
  /** app.py has an earlier answer to offer, because this time Gemini failed. */
  saved: boolean
  /** The result shown is that earlier answer. */
  old: boolean
  /** The result has been opened before, so its lines don't need to appear one by one again. */
  seen: boolean
}

const same = (a: Choice, b: Choice) => a.noteId === b.noteId && (a.noteId === OWN ? a.text === b.text : a.plant === b.plant)

/**
 * The live demo: four steps, one on the page at a time. Nothing is sent to Gemini until "Decode this note" is pressed.
 * A typed note is held here and nowhere else: refreshing the page clears it.
 */
export default function LiveDemo() {
  const [notes, setNotes] = useState<Note[]>([])
  const [notesError, setNotesError] = useState("")
  const [choice, setChoice] = useState<Choice>(() => (
    { noteId: new URLSearchParams(location.search).get("note") === OWN ? OWN : FIRST_NOTE, plant: true, text: "" }
  ))
  const [last, setRun] = useState<Run | null>(null)
  const [step, setStep] = useState(0)
  /** Pressed, but app.py hasn't said anything yet. */
  const [sending, setSending] = useState(false)
  const [refused, setRefused] = useState("")
  const [card, setCard] = useState<number | null>(() => (new URLSearchParams(location.search).has("guide") ? 0 : null))
  const running = useRef<AbortController | null>(null)
  const runs = useRef(0)
  const box = useRef<HTMLTextAreaElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const guideButton = useRef<HTMLButtonElement>(null)

  // Picking another note puts the old result away. Picking the first one again brings it back.
  const run = last && same(last.choice, choice) ? last : null
  /** The furthest step that can be opened. */
  const reached = !run ? 0 : !run.reading ? 1 : isEmpty(run.reading) ? 2 : 3
  const busy = Boolean(run && !run.progress.done && !run.progress.failed && !run.progress.stopped)

  useEffect(() => {
    getNotes().then(setNotes, (e: Error) => setNotesError(e.message))
    return () => running.current?.abort()
  }, [])

  function show(next: number) {
    if (step === 2 && next !== 2) setRun((r) => r && { ...r, seen: true })
    setStep(next)
    // The guide follows along. It never moves on by itself.
    setCard((c) => (c === null || CARDS[c].step === next ? c : CARDS.findIndex((x) => x.step === next)))
  }

  /** Each step is one entry in the browser's history, so its Back button goes back one step and nothing typed is lost. */
  function go(next: number) {
    if (next === step) return
    history.pushState({ step: next }, "")
    show(next)
  }
  useEffect(() => {
    const back = (e: PopStateEvent) => show(Math.min((e.state as { step?: number } | null)?.step ?? 0, reached))
    addEventListener("popstate", back)
    return () => removeEventListener("popstate", back)
  })

  // A new step starts at the top, with its title in focus, so a screen reader reads it out.
  const before = useRef(step)
  useEffect(() => {
    if (before.current === step) return
    before.current = step
    scrollTo({ top: 0, behavior: "instant" })
    title.current?.focus({ preventScroll: true })
  }, [step])

  async function decode() {
    if (sending) return
    running.current?.abort()
    const control = (running.current = new AbortController())
    const own = choice.noteId === OWN
    const n = ++runs.current
    const earlier = run?.reading ?? null
    let left = false
    setRefused("")
    setSending(true)

    function hear(update: Update) {
      if (control.signal.aborted) return
      if (!left) {
        left = true
        setSending(false)
        go(1)
      }
      setRun((r) => {
        const now: Run = r?.n === n ? r : {
          n, choice, progress: START, note: notes.find((x) => x.id === choice.noteId), reading: null, changed: null, saved: false, old: false, seen: false,
        }
        const next = { ...now, progress: advance(now.progress, update) }
        if (update.stage === "failed") return { ...next, saved: update.saved ?? false }
        if (update.stage !== "done") return next
        const note = own ? { id: OWN, title: "Your own note", lines: update.lines ?? [] } : now.note
        return { ...next, note, reading: update.reading, changed: earlier && countChanged(earlier, update.reading) }
      })
    }

    try {
      await (own ? decodeNote(choice.text, hear, control.signal) : readSample(choice.noteId, choice.plant, true, hear, control.signal))
    } catch (e) {
      if (control.signal.aborted) return
      if (e instanceof Refused) {
        // It never set off, so the page stays on the note box.
        setSending(false)
        setRefused(e.message)
        box.current?.focus()
      } else hear({ stage: "failed", error: (e as Error).message })
    }
  }

  function stop() {
    running.current?.abort()
    setRun((r) => r && { ...r, progress: { ...r.progress, stopped: true } })
  }

  /** The answer app.py kept from last time. Nothing goes to Gemini. */
  async function showLast() {
    if (!run) return
    const control = (running.current = new AbortController())
    let kept = true
    try {
      await readSample(run.choice.noteId, run.choice.plant, false, (update) => {
        if (update.stage !== "done") kept = false // app.py was restarted, so it is asking Gemini after all
        else setRun((r) => r && { ...r, reading: update.reading, old: kept })
      }, control.signal)
      if (!control.signal.aborted) go(2)
    } catch (e) {
      setRun((r) => r && { ...r, saved: false, progress: { ...r.progress, failed: (e as Error).message } })
    }
  }

  function choose(next: Choice) {
    setRefused("")
    setChoice(next)
  }

  function turn(next: number) {
    setCard(next)
    if (CARDS[next].step <= reached) go(CARDS[next].step)
  }
  function closeGuide() {
    setCard(null)
    guideButton.current?.focus()
  }

  const problems = run?.reading && !isEmpty(run.reading) ? count(run.reading).blocked + count(run.reading).skipped : 0
  const ringed = card !== null && CARDS[card].step === step ? CARDS[card].target : undefined

  return (
    <div data-guiding={ringed}>
      <aside aria-label="Notice" className="bg-(--deep) px-side py-2.5 text-center text-small max-split:text-left print:bg-transparent print:px-0 print:text-left">
        Reading demo with invented notes. Not medical advice.
      </aside>
      {/* On smaller screens the name scrolls away and only the bar stays, as on the main page. */}
      <header className="bg-background px-side split:hidden print:hidden"><Brand href="/" /></header>
      <nav aria-label="Page" className="top-strip flex flex-wrap items-center gap-x-6 px-side text-small print:hidden">
        <div className="max-split:hidden"><Brand href="/" /></div>
        <p className="mr-auto text-[1.375rem] font-bold tracking-[-0.01em] split:font-medium split:text-soft">Live demo</p>
        <button type="button" ref={guideButton} aria-expanded={card !== null} onClick={() => (card === null ? setCard(CARDS.findIndex((c) => c.step === step)) : closeGuide())} className="bar-link cursor-pointer font-semibold">
          Guide
        </button>
        <a href="/" className="bar-link font-semibold"><span className="max-split:sr-only">Back to&nbsp;</span><span className="split:lowercase">Home</span></a>
      </nav>

      <main className={`glow [--at:0_-20%_auto_50%] before:h-[44rem] ${card === null ? "pb-section" : "pb-[22rem]"} print:pb-0`}>
        <Steps at={step} reached={reached} onGo={go} />
        <h1 ref={title} tabIndex={-1} className="px-side pt-8 text-section text-balance outline-none split:pt-12 print:px-0 print:pt-4">
          {step === 2 && run?.reading ? <Title key={run.n} reading={run.reading} still={run.seen} /> : STEPS[step]}
        </h1>

        {step === 0 && (
          <Choose
            notes={notes}
            error={notesError}
            choice={choice}
            onChoose={choose}
            sending={sending}
            refused={refused}
            onDecode={() => (busy ? go(1) : void decode())}
            box={box}
          />
        )}

        {step === 1 && run && (
          <div className="px-side">
            <p role="status" className="mt-5 max-w-copy text-intro text-pretty">
              {run.reading && !run.old ? `Finished. ${isEmpty(run.reading) ? "Gemini found no instructions in this text." : summary(run.reading)}` : say(run.progress)}
            </p>
            {busy && <p className="mt-2 max-w-copy text-small text-soft">This can take over a minute when Gemini is busy. The app tries up to three models.</p>}
            <div className="mt-6 mb-10 flex flex-wrap gap-3">
              {busy && <Button key="main" variant="plain" onClick={stop}>Stop</Button>}
              {run.reading && <Button key="main" onClick={() => go(2)}>{run.old ? "See the last answer" : "See the result"}<Arrow /></Button>}
              {!busy && !run.reading && (
                <>
                  <Button key="main" onClick={() => void decode()}>Try again</Button>
                  {run.saved && <Button variant="plain" onClick={() => void showLast()}>Show the last answer</Button>}
                </>
              )}
              {!busy && <Button variant="plain" onClick={() => go(0)}>Choose another note</Button>}
            </div>
            <LiveSteps key={run.n} progress={run.progress} reading={run.old ? null : run.reading} own={run.choice.noteId === OWN} />
          </div>
        )}

        {step === 2 && run?.reading && run.note && (
          <Result key={run.n} run={run} note={run.note} reading={run.reading} onAgain={() => void decode()} sending={sending} onAnother={() => go(0)} onNext={() => go(3)} />
        )}

        {step === 3 && run?.reading && run.note && (
          <Timeline key={run.n} note={run.note} reading={run.reading} onBack={() => go(2)} onAnother={() => go(0)} />
        )}
      </main>

      {card !== null && (
        <Guide card={card} step={step} reached={reached} problems={problems} onTurn={turn} onClose={closeGuide} />
      )}
    </div>
  )
}

/** Where you are. Wide screens can go back to any step that has been reached. Phones use the buttons on each step. */
function Steps({ at, reached, onGo }: { at: number; reached: number; onGo: (step: number) => void }) {
  return (
    <nav aria-label="Steps of the demo" className="px-side pt-4 print:hidden split:pt-6">
      <ol className="grid grid-cols-4 gap-2.5 max-split:hidden">
        {STEPS.map((name, i) => (
          <li key={name}>
            <Button
              variant="plain"
              aria-current={i === at ? "step" : undefined}
              disabled={i > reached}
              focusableWhenDisabled
              onClick={() => onGo(i)}
              className="w-full lift-choice"
            >
              {name}
            </Button>
          </li>
        ))}
      </ol>
      <div className="split:hidden">
        <p className="text-small font-semibold text-soft">Step {at + 1} of {STEPS.length}</p>
        <div aria-hidden className="mt-2 grid grid-cols-4 gap-1.5">
          {STEPS.map((name, i) => <span key={name} className={`h-2 rounded-full ${i <= at ? "bg-foreground" : "bg-join"}`} />)}
        </div>
      </div>
    </nav>
  )
}
