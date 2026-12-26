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

/** The checker was not run. `box` is the box to fix: "line" or "plain". */
export class Refused extends Error {
  box: "line" | "plain"
  constructor(message: string, box: "line" | "plain") {
    super(message)
    this.box = box
  }
}

async function get<T>(url: string, init: RequestInit = {}): Promise<T> {
  let response: Response
  let data: unknown
  try {
    // extract.py can try three models for about 20 seconds each.
    response = await fetch(url, { signal: AbortSignal.timeout(90_000), ...init })
    data = await response.json()
  } catch (error) {
    const slow = error instanceof DOMException && error.name === "TimeoutError"
    throw new Error(slow ? `${init.method ? "The checker" : "The AI"} took too long to answer. Try again.` : UNREACHABLE, { cause: error })
  }
  if (!response.ok) {
    const { error, box } = data as { error?: string; box?: "line" | "plain" }
    throw error && box ? new Refused(error, box) : new Error(error ?? UNREACHABLE)
  }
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

/** What own_text.py sends back. */
export type OwnCheck = { line: string; sentence: string; problems: string[] }

/** The text goes in the body, never the address, so it stays out of the browser's history and the terminal. */
export const checkOwnText = (line: string, plain: string) =>
  get<OwnCheck>("/api/check", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ line, plain }),
    signal: AbortSignal.timeout(20_000),
  })
