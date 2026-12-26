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
    <Button type="submit" disabled={sending} focusableWhenDisabled data-guide="decode" className="min-h-14 px-7 text-[1.25rem] max-[40rem]:w-full max-[40rem]:justify-between">
      {slow ? "Sending…" : "Decode this note"}
      <Arrow />
    </Button>
  )

  if (error) {
    return (
      <div className="px-side">
        <div role="alert" className="mt-8 card-blocked px-6 py-6 split:px-8">
          <p className="card-title text-blocked">{error}</p>
          <Button variant="plain" className="mt-4" onClick={() => location.reload()}>Try again</Button>
        </div>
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
        className="mt-6 grid grid-cols-1 gap-3 rounded-panel min-[40rem]:grid-cols-2 split:mt-8 split:gap-4 min-[72rem]:grid-cols-4"
      >
        {cards.map(({ id, title, about }) => (
          <Toggle
            key={id}
            value={id}
            className="group flex cursor-pointer flex-wrap content-start items-baseline gap-x-3 rounded-panel lift lift-plain lift-choice px-6 py-4 text-left split:py-5"
          >
            <span className="card-title grow min-[72rem]:w-full">{title}</span>
            <span className="mt-0.5 w-full text-small max-[72rem]:order-last">{about}</span>
            <span className="flex items-center gap-1.5 text-small font-bold group-not-aria-pressed:hidden">
              <svg aria-hidden viewBox="0 0 14 14" fill="none" className="size-3.5 stroke-current" strokeWidth={2.4}><path d="M1.5 7.5L5.5 11.5L12.5 3" /></svg>
              Chosen
            </span>
          </Toggle>
        ))}
      </ToggleGroup>

      <form
        noValidate
        className="mt-8 split:mt-10"
        onSubmit={(e) => {
          e.preventDefault()
          onDecode()
        }}
      >
        {choice.noteId === OWN ? (
          <OwnNote text={choice.text} onWrite={(text) => onChoose({ ...choice, text })} refused={refused} box={box} button={button} />
        ) : (
          <div className="grid grid-cols-1 gap-x-14 gap-y-8 split:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <div>
              <div className="card-note rounded-panel px-6 py-5 split:min-h-[21rem] split:px-8 split:py-7">
                <h2 className="mb-1.5 text-small font-bold">Original note</h2>
                <NoteLines lines={note?.lines ?? []} />
              </div>
              <p className="mt-3 text-small text-soft">Decoding sends this invented note to Google Gemini.</p>
            </div>
            <div className="split:pt-2">
              <label className="flex min-h-12 cursor-pointer flex-wrap items-center gap-x-3.5 font-semibold">
                <Switch checked={choice.plant} onCheckedChange={(plant) => onChoose({ ...choice, plant })} />
                Plant known mistakes
              </label>
              <p className="mt-1.5 mb-7 max-w-[28rem] text-small text-soft text-pretty">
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
