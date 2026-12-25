// The shapes app.py sends. Keep in step with read_note() there and build() in timeline.py.
export type Note = { id: string; title: string; lines: string[] }

export type Kind = "medicines" | "follow_ups" | "warnings"

export type Item = {
  plain: string
  quote: string
  /** Which lines of the note the quote is on, counted from 0. Empty if it isn't in the note. */
  lines: number[]
  action?: "take" | "stop"
  planted?: boolean
  date?: string | null
  timing?: "date" | "unclear" | "none" | null
}

export type Step = {
  text: string | null
  blocked: boolean
  date?: string | null
  timing?: Item["timing"]
}

export type Reading = {
  model: string
  accepted: Record<Kind, Item[]>
  rejected: { kind: Kind; item: Item; problems: string[] }[]
  timeline: { dated: Step[]; missing: { code: string; text: string }[] }
  skipped: string[]
}

const UNREACHABLE = "Can't reach the app. Check that app.py is still running."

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
  if (!response.ok) {
    throw new Error((data as { error?: string }).error ?? UNREACHABLE)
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
