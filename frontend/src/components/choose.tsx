import type { Ref } from "react"
import { Toggle } from "@base-ui/react/toggle"

import { Arrow } from "@/components/arrow"
import { NoteLines } from "@/components/demo"
import { OwnNote } from "@/components/own-note"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup } from "@/components/ui/toggle-group"
import type { Note } from "@/lib/api"
import { useSlow } from "@/lib/use-slow"

/** Stands in for a sample's id when the note is typed. */
export const OWN = "own"
export type Choice = { noteId: string; plant: boolean; text: string }

const ABOUT: Record<string, string> = {
  "note-1-clear": "Mostly plain words",
  "note-2-jargon": "Lots of shorthand",
  "note-3-gaps": "Some details are missing",
}

type Props = {
  notes: Note[]
  /** Why the samples couldn't be loaded, or "". */
  error: string
  choice: Choice
  onChoose: (choice: Choice) => void
  sending: boolean
  /** Why a typed note was turned away, or "". */
  refused: string
  onDecode: () => void
  box: Ref<HTMLTextAreaElement>
}

/** Step 1. Three invented notes, or a box for a made-up one. */
export function Choose({ notes, error, choice, onChoose, sending, refused, onDecode, box }: Props) {
  const slow = useSlow(sending)
  const note = notes.find((n) => n.id === choice.noteId)
  const cards = [...notes.map((n) => ({ id: n.id, title: n.title, about: ABOUT[n.id] ?? "Invented note" })), { id: OWN, title: "Your own note", about: "Type or paste a made-up one" }]
  const button = (
    <Button type="submit" disabled={sending} focusableWhenDisabled data-guide="decode" className="min-h-14 text-lg max-split:w-full max-split:justify-between">
      {slow ? "Sending…" : "Decode this note"}
      <Arrow />
    </Button>
  )

  if (error) {
    return (
      <div role="alert" className="panel mt-6 rounded-panel bg-blocked-bg py-6">
        <p className="text-lg font-bold text-blocked">{error}</p>
        <Button variant="plain" className="mt-4" onClick={() => location.reload()}>Try again</Button>
      </div>
    )
  }

  return (
    <div className="px-side">
      <ToggleGroup
        data-guide="notes"
        aria-label="Notes"
        value={[choice.noteId]}
        onValueChange={([noteId]) => noteId && onChoose({ ...choice, noteId })}
        className="mt-5 grid grid-cols-1 gap-2.5 rounded-panel split:mt-6 split:grid-cols-4 split:gap-4"
      >
        {cards.map(({ id, title, about }) => (
          <Toggle
            key={id}
            value={id}
            className={`group grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] content-start items-baseline gap-x-3 rounded-panel px-6 py-3.5 text-left inset-ring-foreground hover:inset-ring-2 aria-pressed:pop aria-pressed:inset-ring-4 split:grid-cols-1 split:py-5 ${id === OWN ? "bg-paper inset-ring-2" : "bg-note"}`}
          >
            <span className="text-lg font-bold split:text-2xl split:leading-[1.3]">{title}</span>
            <span className="max-split:order-last max-split:col-span-2">{about}</span>
            <span className="font-bold group-not-aria-pressed:invisible split:mt-1">Chosen</span>
          </Toggle>
        ))}
      </ToggleGroup>

      <form
        noValidate
        className="mt-6 split:mt-8"
        onSubmit={(e) => {
          e.preventDefault()
          onDecode()
        }}
      >
        {choice.noteId === OWN ? (
          <OwnNote text={choice.text} onWrite={(text) => onChoose({ ...choice, text })} refused={refused} box={box} button={button} />
        ) : (
          <div className="grid grid-cols-1 gap-x-12 gap-y-6 split:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <div>
              <div className="rounded-panel bg-note px-6 py-5 split:min-h-[21rem]">
                <h2 className="mb-1 font-bold">Original note</h2>
                <NoteLines lines={note?.lines ?? []} />
              </div>
              <p className="mt-2 text-soft">Decoding sends this invented note to Google Gemini.</p>
            </div>
            <div className="split:pt-2">
              <label className="flex min-h-12 cursor-pointer flex-wrap items-center gap-x-3 text-lg font-semibold">
                <Switch checked={choice.plant} onCheckedChange={(plant) => onChoose({ ...choice, plant })} />
                Plant known mistakes
              </label>
              <p className="mt-1 mb-5 max-w-[42ch] text-soft text-pretty">
                Swaps in a wrong sentence, labelled as planted, so you can watch code block it.
              </p>
              {button}
            </div>
          </div>
        )}
      </form>
    </div>
  )
}
