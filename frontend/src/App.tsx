import { useEffect, useRef, useState } from "react"

import { Challenge } from "@/components/challenge"
import { Demo } from "@/components/demo"
import { Opening } from "@/components/opening"
import { Dates, Footer, Impact, Limits, Mistakes, RealMistake } from "@/components/sections"
import { Status, Waiting } from "@/components/status"
import { COVERED_MS, Sweep, wantsLessMotion } from "@/components/sweep"
import { Timeline } from "@/components/timeline"
import { TopBar } from "@/components/top-bar"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { getNotes, getReading, type Note, type Reading } from "@/lib/api"

const FIRST_NOTE = "note-2-jargon" // the one with the most shorthand

type Request = { noteId: string; plant: boolean; fresh: boolean }
type Shown = { note?: Note; reading: Reading | null; failed: boolean }
type Answer = { request: Request; reading?: Reading; error?: string }

export default function App() {
  const [notes, setNotes] = useState<Note[]>([])
  const [notesError, setNotesError] = useState("")
  const [request, setRequest] = useState<Request>({ noteId: FIRST_NOTE, plant: true, fresh: false })
  const [answer, setAnswer] = useState<Answer | null>(null)

  useEffect(() => {
    getNotes().then(setNotes, (e: Error) => setNotesError(e.message))
  }, [])

  useEffect(() => {
    let current = true // an answer for a note that was left behind is ignored
    getReading(request.noteId, request.plant, request.fresh).then(
      (reading) => current && setAnswer({ request, reading }),
      (e: Error) => current && setAnswer({ request, error: e.message })
    )
    return () => {
      current = false
    }
  }, [request])

  const loading = answer?.request !== request
  const reading = (!loading && answer?.reading) || null
  const error = notesError || (!loading && answer?.error) || ""
  const note = notes.find((n) => n.id === request.noteId)

  // While the columns close, the demo keeps showing what it had. The new answer is fetched and counted straight away.
  const shown: Shown = { note, reading, failed: Boolean(error) }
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
      <aside aria-label="Notice" className="bg-foreground px-side py-3 text-paper">
        Reading demo with invented notes. Not medical advice. Ask your doctor or pharmacist about your own care.
      </aside>

      {/* "contents" lets the bar stay on screen for the whole page, not just the header. */}
      <header className="contents">
        <TopBar />
        <p className="px-side pt-4 text-lg font-bold split:hidden">Discharge Decoder</p>
        <h1 className="mt-2 px-side split:mt-3 text-headline font-bold tracking-[-0.015em] text-balance">
          Hospital discharge notes in plain language
        </h1>
        <div className="mt-4 split:mt-5 min-[84rem]:flex">
          <Opening />
          <p className="max-w-[72ch] px-side text-lg text-pretty split:mt-5 min-[84rem]:mt-3 min-[84rem]:pl-10">
            AI rewrites the instructions. Code blocks a sentence if its numbers or key words don't match the note.
          </p>
        </div>
      </header>

      <main>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3 px-side pt-5 pb-5">
          <ToggleGroup
            aria-label="Sample notes"
            value={[request.noteId]}
            onValueChange={([noteId]) => noteId && ask({ ...request, noteId, fresh: false })}
          >
            {notes.map((n) => (
              <ToggleGroupItem key={n.id} value={n.id}>{n.title}</ToggleGroupItem>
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
            Ask the AI again
          </Button>
        </div>

        <Status last={answer?.reading ?? null} loading={loading} error={error} hasNote={Boolean(note)} onRetry={retry} ref={status} />
        {(demo.note || !demo.failed) && (
          <div className="relative">
            <Demo note={demo.note} reading={demo.reading} waiting={<Waiting failed={demo.failed} />} />
            {sweeps > 0 && <Sweep key={sweeps} />}
          </div>
        )}
        <div className={`copy border-t-2 border-foreground py-6 text-soft ${error ? "split:hidden" : ""}`}>
          <div className="px-side split:col-start-3 split:pl-8">
            {reading && note && <p>Plain language written by {reading.model}.</p>}
            {!error && <p>Underlined words have a partner on the other side. Point at, tap or tab to one to see both.</p>}
            {!error && <p className="split:hidden">Code made the marks beside each line, not the AI.</p>}
            {!error && <p className="max-w-[60ch] text-pretty max-split:mt-2">
              "Passed" means the quotes, numbers and key words matched. Other changes in meaning can still get through,
              so read the original line too.
            </p>}
            <Button variant="plain" className="text-foreground not-first:mt-4 split:hidden" disabled={loading} focusableWhenDisabled onClick={retry}>
              Ask the AI again
            </Button>
          </div>
        </div>

        <Timeline note={note} reading={reading} failed={Boolean(error)} />
        <Impact />
        <Challenge />
        <Mistakes />
        <RealMistake />
        <Dates />
        <Limits />
      </main>

      <Footer />
    </>
  )
}
