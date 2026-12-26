import { useEffect, useRef, useState } from "react"

import { About } from "@/components/about"
import { Challenge } from "@/components/challenge"
import { Demo } from "@/components/demo"
import { HowItWorks } from "@/components/how-it-works"
import { Intro } from "@/components/intro"
import { Opening } from "@/components/opening"
import { OwnNote } from "@/components/own-note"
import { Dates, Footer, Impact, Limits, Mistakes, RealMistake } from "@/components/sections"
import { Status, Waiting } from "@/components/status"
import { COVERED_MS, Edge, Sweep, wantsLessMotion } from "@/components/sweep"
import { Timeline } from "@/components/timeline"
import { TopBar } from "@/components/top-bar"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { countChanged, type Renewed } from "@/lib/entries"
import { useSlow } from "@/lib/use-slow"
import { getNotes, readSample, type Note, type Reading } from "@/lib/api"
import { advance, START, type Progress } from "@/lib/progress"

const FIRST_NOTE = "note-2-jargon" // the one with the most shorthand

type Request = { noteId: string; plant: boolean; fresh: boolean }
type Shown = { note?: Note; reading: Reading | null; error: string; progress: Progress }
type Answer = { request: Request; reading?: Reading; error?: string; renewed?: Renewed }

export default function App() {
  const [notes, setNotes] = useState<Note[]>([])
  const [notesError, setNotesError] = useState("")
  const [request, setRequest] = useState<Request>({ noteId: FIRST_NOTE, plant: true, fresh: false })
  const [answer, setAnswer] = useState<Answer | null>(null)
  /** What app.py has reported for a request. Updates for an earlier one are dropped. */
  const [live, setLive] = useState<{ request: Request; progress: Progress } | null>(null)

  useEffect(() => {
    getNotes().then(setNotes, (e: Error) => setNotesError(e.message))
  }, [])

  useEffect(() => {
    let current = true // an answer for a note that was left behind is ignored
    const started = performance.now()
    function show(reading: Reading) {
      if (!request.fresh) return setAnswer({ request, reading })
      const at = new Date().toLocaleTimeString("en-GB")
      const seconds = (performance.now() - started) / 1000
      setAnswer((last) => {
        const same = last?.reading && last.request.noteId === request.noteId && last.request.plant === request.plant
        return { request, reading, renewed: { at, seconds, changed: same ? countChanged(last.reading!, reading) : null } }
      })
    }
    readSample(request.noteId, request.plant, request.fresh, (update) => {
      if (!current) return
      setLive((l) => ({ request, progress: advance(l?.request === request ? l.progress : START, update) }))
      if (update.stage === "done") show(update.reading)
      if (update.stage === "failed") setAnswer({ request, error: update.error })
    }).catch((e: Error) => current && setAnswer({ request, error: e.message }))
    return () => {
      current = false
    }
  }, [request])

  const loading = answer?.request !== request
  const asking = useSlow(loading)
  const reading = (!loading && answer?.reading) || null
  const progress = live?.request === request ? live.progress : START
  const error = notesError || (!loading && answer?.error) || ""
  const note = notes.find((n) => n.id === request.noteId)

  // While the columns close, the demo keeps showing what it had. The new answer is fetched and counted straight away.
  const shown: Shown = { note, reading, error, progress }
  const [held, setHeld] = useState<Shown | null>(null)
  const [sweeps, setSweeps] = useState(0)
  const demo = held ?? shown

  useEffect(() => {
    const timer = setTimeout(() => setHeld(null), COVERED_MS)
    return () => clearTimeout(timer)
  }, [sweeps])

  function ask(next: Request) {
    if (!wantsLessMotion()) {
      setHeld(demo)
      setSweeps(sweeps + 1)
    }
    setRequest(next)
  }

  const status = useRef<HTMLDivElement>(null)
  const askAgain = () => ask({ ...request, fresh: true })
  function retry() {
    if (notesError) return location.reload()
    askAgain()
    status.current?.focus() // "Try again" is about to disappear. On phones this also scrolls up to the result.
  }

  return (
    <>
      <Intro />

      {/* Everything from here on is one sheet that slides up over the title page. */}
      <div className="relative z-10 bg-paper">
        <Edge className="rise-edge" />
        <TopBar />
        <main>
        <About />
        {/* The bar at the top is 3.25rem and scroll-padding leaves 4.5rem, so this closes the gap. */}
        <div id="demo" className="scroll-mt-[-1.25rem] pt-3 min-[84rem]:flex">
          <Opening />
          <p className="max-w-[72ch] px-side text-lg text-pretty split:mt-5 min-[84rem]:mt-3 min-[84rem]:pl-10">
            AI rewrites the instructions. Code blocks a sentence if its numbers or words don't match the note.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3 px-side pt-5 pb-5">
          <ToggleGroup
            aria-label="Sample notes"
            value={[request.noteId]}
            onValueChange={([noteId]) => noteId && ask({ ...request, noteId, fresh: false })}
          >
            {notes.map((n) => (
              <ToggleGroupItem key={n.id} value={n.id} className="aria-pressed:pop">{n.title}</ToggleGroupItem>
            ))}
          </ToggleGroup>
          <label className="flex min-h-12 cursor-pointer flex-wrap items-center gap-x-3 font-semibold">
            <Switch
              checked={request.plant}
              onCheckedChange={(plant) => ask({ ...request, plant, fresh: false })}
            />
            Plant known mistakes
          </label>
          <Button
            variant="plain"
            className="max-split:hidden min-[1280px]:ml-auto"
            disabled={loading}
            focusableWhenDisabled
            onClick={notesError ? retry : askAgain}
          >
            {asking ? "Asking the AI…" : "Ask the AI again"}
          </Button>
        </div>

        <Status last={answer?.reading ?? null} renewed={answer?.renewed} progress={progress} loading={loading} error={error} hasNote={Boolean(note)} onRetry={retry} ref={status} />
        {(demo.note || !demo.error) && (
          <div className="relative" aria-busy={loading}>
            <Demo note={demo.note} reading={demo.reading} waiting={<Waiting progress={demo.progress} error={demo.error} />} />
            {sweeps > 0 && <Sweep key={sweeps} />}
          </div>
        )}
        <div className={`copy border-t-2 border-foreground py-6 text-soft ${error ? "split:hidden" : ""}`}>
          <div className="px-side split:col-start-3 split:pl-8">
            {reading && note && <p>Plain language written by {reading.model}.</p>}
            {!error && <p>Underlined words have a partner on the other side. Point at, tap or tab to one to see both.</p>}
            {!error && <p className="split:hidden">Code made the marks beside each line, not the AI.</p>}
            {!error && <p className="max-w-[60ch] text-pretty max-split:mt-2">
              "Passed" means the quotes, numbers and words matched. The same words in a different order can still get
              through, so read the original line too.
            </p>}
            <Button variant="plain" className="text-foreground not-first:mt-4 split:hidden" disabled={loading} focusableWhenDisabled onClick={retry}>
              {asking ? "Asking the AI…" : "Ask the AI again"}
            </Button>
          </div>
        </div>

        <HowItWorks />
        <Timeline note={note} reading={reading} failed={Boolean(error)} />
        <Impact />
        <Challenge />
        <OwnNote />
        <Mistakes />
        <RealMistake />
        <Dates />
        <Limits />
        </main>

        <Footer />
      </div>
    </>
  )
}
