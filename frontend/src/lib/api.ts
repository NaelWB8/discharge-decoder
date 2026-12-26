// The shapes app.py sends. Keep in step with read_note() there and build() in timeline.py.
export type Note = { id: string; title: string; lines: string[] }

export type Kind = "medicines" | "follow_ups" | "warnings"

/** From reminders.py. days is null when the note gives no end. */
export type Reminder = { times: number; days: number | null } | { why: "as_needed" | "stop" | "unclear" }

export type Item = {
  /** Medicines only. */
  name?: string
  plain: string
  quote: string
  /** Which lines of the note the quote is on, counted from 0. Empty if it isn't in the note. */
  lines: number[]
  action?: "take" | "stop"
  planted?: boolean
  date?: string | null
  timing?: "date" | "unclear" | "none" | null
  /** Medicines that passed only. */
  reminder?: Reminder
}

export type Step = {
  text: string | null
  blocked: boolean
  date?: string | null
  timing?: Item["timing"]
}

export type Reading = {
  model: string
  /** The discharge date in the note. */
  discharged: string | null
  accepted: Record<Kind, Item[]>
  rejected: { kind: Kind; item: Item; problems: string[] }[]
  timeline: { dated: Step[]; missing: { code: string; text: string }[] }
  skipped: string[]
}

const UNREACHABLE = "Can't reach the app. Check that app.py is still running."

/** The note was turned away before anything was sent to Gemini. The message says what to change. */
export class Refused extends Error {}

async function get<T>(url: string): Promise<T> {
  let response: Response
  let data: unknown
  try {
    // extract.py can try three models for about 20 seconds each.
    response = await fetch(url, { signal: AbortSignal.timeout(90_000) })
    data = await response.json()
  } catch (error) {
    const slow = error instanceof DOMException && error.name === "TimeoutError"
    throw new Error(slow ? "The AI took too long to answer. Try again." : UNREACHABLE, { cause: error })
  }
  if (!response.ok) throw new Error((data as { error?: string }).error ?? UNREACHABLE)
  return data as T
}

export const getNotes = () => get<Note[]>("/api/notes")

export function getReading(noteId: string, plant: boolean, fresh: boolean) {
  const query = new URLSearchParams({ note: noteId })
  if (plant) query.set("plant", "1")
  if (fresh) query.set("fresh", "1")
  return get<Reading>(`/api/read?${query}`)
}

/** What challenge.py sends. The page only ever sends choice numbers, never text. */
export type Attempt = {
  line: string
  slots: { title: string; options: string[] }[]
  pick: number[]
  sentence: string
  problems: string[]
  /** How the chosen words differ from the note. Written by hand, not found by the checker. */
  differences: string[]
}

export const getAttempt = (pick: number[]) => get<Attempt>(`/api/try?pick=${pick.join(",")}`)

/** What how_it_works.py sends. The page only sends which of the two sentences to follow. */
export type Example = {
  line: string
  labels: string[]
  pick: number
  sentence: string
  planted: boolean
  problems: string[]
}

export const getExample = (pick: number) => get<Example>(`/api/example?pick=${pick}`)

/** What app.py sends while it decodes a typed note: one of these each time something really happens. */
export type Update =
  | { stage: "received"; lines: number }
  | { stage: "asking"; model: string }
  | { stage: "no_answer"; model: string; /** Follows the model's name: "was busy". */ why: string }
  | { stage: "answered"; model: string; seconds: number; sentences: number }
  | { stage: "checking" }
  | { stage: "checked"; seconds: number }
  | { stage: "second"; blocked: number; skipped: number }
  | { stage: "second_failed" }
  | { stage: "second_checked" }
  | { stage: "done"; lines: string[]; reading: Reading }
  | { stage: "failed"; error: string }

/**
 * Sends a typed note and passes on each update the moment it arrives. The last one is "done" or "failed".
 * The note goes in the body, never the address, so it stays out of the browser's history and the terminal.
 */
export async function decodeNote(note: string, onUpdate: (update: Update) => void, signal: AbortSignal) {
  let ended = false
  try {
    const response = await fetch("/api/decode", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note }),
      signal,
    })
    if (!response.ok) throw new Refused(((await response.json()) as { error?: string }).error ?? UNREACHABLE)
    const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader()
    let rest = ""
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      const lines = (rest + value).split("\n")
      rest = lines.pop()!
      for (const line of lines) {
        const update = JSON.parse(line) as Update
        ended ||= update.stage === "done" || update.stage === "failed"
        onUpdate(update)
      }
    }
  } catch (error) {
    if (error instanceof Refused || signal.aborted) throw error
    throw new Error(UNREACHABLE, { cause: error })
  }
  if (!ended) throw new Error(UNREACHABLE)
}
