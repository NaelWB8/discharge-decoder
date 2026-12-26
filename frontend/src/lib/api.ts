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
    response = await fetch(url, { signal: AbortSignal.timeout(20_000) })
    data = await response.json()
  } catch (error) {
    const slow = error instanceof DOMException && error.name === "TimeoutError"
    throw new Error(slow ? "The app took too long to answer. Try again." : UNREACHABLE, { cause: error })
  }
  if (!response.ok) throw new Error((data as { error?: string }).error ?? UNREACHABLE)
  return data as T
}

export const getNotes = () => get<Note[]>("/api/notes")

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

/** What app.py sends while a note is read: one of these each time something really happens. */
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
  | { stage: "done"; /** Only for a typed note. */ lines?: string[]; reading: Reading }
  | { stage: "failed"; error: string; /** app.py still has the last answer to this sample. */ saved?: boolean }

// extract.py can try three models for about 20 seconds each, then ask one of them again.
const LONGEST = 100_000

/** Passes on each update the moment it arrives. The last one is "done" or "failed". */
async function follow(url: string, onUpdate: (update: Update) => void, init: RequestInit = {}, left?: AbortSignal) {
  const wait = new AbortController()
  const timer = setTimeout(() => wait.abort(), LONGEST)
  left?.addEventListener("abort", () => wait.abort())
  let ended = false
  try {
    const response = await fetch(url, { ...init, signal: wait.signal })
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
    if (error instanceof Refused) throw error
    throw new Error(wait.signal.aborted ? "The AI took too long to answer. Try again." : UNREACHABLE, { cause: error })
  } finally {
    clearTimeout(timer)
  }
  if (!ended) throw new Error(UNREACHABLE)
}

/** Asks Gemini again if "fresh". Otherwise app.py may send the answer it saved, and then the only update is "done". */
export function readSample(noteId: string, plant: boolean, fresh: boolean, onUpdate: (update: Update) => void, left: AbortSignal) {
  const query = new URLSearchParams({ note: noteId })
  if (plant) query.set("plant", "1")
  if (fresh) query.set("fresh", "1")
  return follow(`/api/live?${query}`, onUpdate, {}, left)
}

/** The note goes in the body, never the address, so it stays out of the browser's history and the terminal. */
export const decodeNote = (note: string, onUpdate: (update: Update) => void, left: AbortSignal) =>
  follow("/api/decode", onUpdate, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ note }),
  }, left)
