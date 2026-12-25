import { useEffect, useState } from "react"

import { Demo } from "@/components/demo"
import { Dates, Footer, Impact, Limits, Mistakes, RealMistake } from "@/components/sections"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { getNotes, getReading, type Note, type Reading } from "@/lib/api"

const FIRST_NOTE = "note-2-jargon" // the one with the most shorthand

type Request = { noteId: string; plant: boolean; fresh: boolean }
type Answer = { request: Request; reading?: Reading; error?: string }

function summary({ accepted, rejected, skipped }: Reading) {
  const passed = Object.values(accepted).flat().length
  let text = `${passed} ${passed === 1 ? "sentence" : "sentences"} passed the check, ${rejected.length || "none"}\u00a0blocked.`
  if (skipped.length) text += ` The AI skipped ${skipped.length} ${skipped.length === 1 ? "line" : "lines"}.`
  return text
}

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

  return (
    <>
      <p className="bg-foreground px-side py-3 text-paper">
        Reading demo with invented notes. Not medical advice. Ask your doctor or pharmacist about your own care.
      </p>

      <header className="px-side pt-6 pb-7">
        <div className="flex items-baseline justify-between gap-8">
          <p className="text-lg font-[680]">Discharge Decoder</p>
          <nav aria-label="Page" className="flex gap-6 font-[550] max-split:hidden">
            <a className="text-primary underline-offset-4 hover:underline" href="#mistakes">Mistakes</a>
            <a className="text-primary underline-offset-4 hover:underline" href="#dates">Dates</a>
            <a className="text-primary underline-offset-4 hover:underline" href="#limits">Limits</a>
          </nav>
        </div>
        <h1 className="mt-6 text-headline font-[630] text-balance">Hospital discharge notes in plain language</h1>
        <p className="mt-3 max-w-[72ch] text-lg text-pretty">
          AI rewrites each line. Code checks it against the note, and blocks sentences that don't match.
        </p>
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
          <label className="flex min-h-12 cursor-pointer items-center gap-3 font-[550]">
            <Checkbox
              checked={request.plant}
              onCheckedChange={(plant) => setRequest({ ...request, plant, fresh: false })}
            />
            Plant known mistakes
          </label>
          <Button
            variant="plain"
            className="split:ml-auto"
            disabled={loading}
            focusableWhenDisabled
            onClick={() => (notesError ? location.reload() : setRequest({ ...request, fresh: true }))}
          >
            {error ? "Try again" : "Ask the AI again"}
          </Button>
        </div>

        <Demo
          note={note}
          reading={reading}
          status={
            <>
              <p role="status" className={`text-lg font-[630] ${error ? "text-destructive" : ""}`}>
                {error || (reading ? summary(reading) : "Reading the note. This can take up to a minute when the AI is busy.")}
              </p>
              <p className="mt-1 max-w-[58ch] text-soft">
                {reading
                  ? "The AI explains medicines, follow-ups and warning signs. The other lines stay as written."
                  : error ? "There is no plain version yet. The note is shown as written." : "Until then, the note is shown as written."}
              </p>
            </>
          }
        />
        <div className="border-t px-side py-6 text-soft">
          {reading && <p>Plain language written by {reading.model}.</p>}
          <p className="max-w-[65ch]">
            "Passed" means the quotes, numbers and key words matched. Other changes in meaning can still get through, so
            read the original line too.
          </p>
        </div>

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
