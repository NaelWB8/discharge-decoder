import { useEffect, useRef, useState } from "react"

import { Demo } from "@/components/demo"
import { Opening } from "@/components/opening"
import { Dates, Footer, Impact, Limits, Mistakes, RealMistake } from "@/components/sections"
import { Status } from "@/components/status"
import { Timeline } from "@/components/timeline"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { getNotes, getReading, type Note, type Reading } from "@/lib/api"

const FIRST_NOTE = "note-2-jargon" // the one with the most shorthand

type Request = { noteId: string; plant: boolean; fresh: boolean }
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

  const status = useRef<HTMLDivElement>(null)
  const askAgain = () => setRequest({ ...request, fresh: true })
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

      <header className="px-side pt-5 pb-6 split:pt-6 split:pb-7">
        <div className="flex items-baseline justify-between gap-8">
          <p className="text-lg font-[680]">Discharge Decoder</p>
          <nav aria-label="Page" className="flex gap-6 font-[550] max-split:hidden">
            <a className="text-primary underline-offset-4 hover:underline" href="#next">Next steps</a>
            <a className="text-primary underline-offset-4 hover:underline" href="#mistakes">Mistakes</a>
            <a className="text-primary underline-offset-4 hover:underline" href="#dates">Dates</a>
            <a className="text-primary underline-offset-4 hover:underline" href="#limits">Limits</a>
          </nav>
        </div>
        <h1 className="mt-3 split:mt-6 text-headline font-[630] text-balance">Hospital discharge notes in plain language</h1>
        <p className="mt-3 max-w-[72ch] text-lg text-pretty">
          AI rewrites the instructions. Code blocks a sentence if its numbers or key words don't match the note.
        </p>
        <Opening />
      </header>

      <main>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3 px-side pb-6">
          <ToggleGroup
            aria-label="Sample notes"
            value={[request.noteId]}
            onValueChange={([noteId]) => noteId && setRequest({ ...request, noteId, fresh: false })}
          >
            {notes.map((n) => (
              <ToggleGroupItem key={n.id} value={n.id}>{n.title}</ToggleGroupItem>
            ))}
          </ToggleGroup>
          <label className="flex min-h-12 cursor-pointer flex-wrap items-center gap-x-3 font-[550]">
            <Switch
              checked={request.plant}
              onCheckedChange={(plant) => setRequest({ ...request, plant, fresh: false })}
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

        <Demo
          note={note}
          reading={reading}
          status={
            <Status last={answer?.reading ?? null} loading={loading} error={error} hasNote={Boolean(note)} onRetry={retry} ref={status} />
          }
        />
        <div className="border-t px-side py-6 text-soft">
          {reading && note && <p>Plain language written by {reading.model}.</p>}
          <p className="max-w-[65ch]">
            "Passed" means the quotes, numbers and key words matched. Other changes in meaning can still get through, so
            read the original line too.
          </p>
          <Button variant="plain" className="mt-4 split:hidden" disabled={loading} focusableWhenDisabled onClick={retry}>
            Ask the AI again
          </Button>
        </div>

        <Timeline note={note} reading={reading} failed={Boolean(error)} />
        <Impact />
        <Mistakes />
        <RealMistake />
        <Dates />
        <Limits />
      </main>

      <Footer />
    </>
  )
}
