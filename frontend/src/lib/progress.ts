import type { Update } from "./api"

// What has really happened to a note so far. It changes only when app.py sends an update, never on a timer.

type Miss = { model: string; why: string }
/** One request to Gemini, which can go through several models. */
type Ask = { asking: string; missed: Miss[]; model: string; seconds: number | null; sentences: number }

export type Progress = {
  lines: number | null
  ask: Ask | null
  check: "running" | "done" | null
  checkSeconds: number
  second: (Ask & { blocked: number; skipped: number; ended: "used" | "failed" | null }) | null
  /** "" until something goes wrong. */
  failed: string
  stopped: boolean
  done: boolean
}

export const START: Progress = {
  lines: null, ask: null, check: null, checkSeconds: 0, second: null, failed: "", stopped: false, done: false,
}

const ASK: Ask = { asking: "", missed: [], model: "", seconds: null, sentences: 0 }

export function advance(p: Progress, u: Update): Progress {
  /** The request that is under way: the second try once there is one. */
  const asked = (change: (ask: Ask) => Partial<Ask>): Progress =>
    p.second ? { ...p, second: { ...p.second, ...change(p.second) } } : { ...p, ask: { ...(p.ask ?? ASK), ...change(p.ask ?? ASK) } }

  switch (u.stage) {
    case "received": return { ...p, lines: u.lines }
    case "asking": return asked(() => ({ asking: u.model }))
    case "no_answer": return asked((ask) => ({ asking: "", missed: [...ask.missed, { model: u.model, why: u.why }] }))
    case "answered": return asked(() => ({ asking: "", model: u.model, seconds: u.seconds, sentences: u.sentences }))
    case "checking": return { ...p, check: "running" }
    case "checked": return { ...p, check: "done", checkSeconds: u.seconds }
    case "second": return { ...p, second: { ...ASK, blocked: u.blocked, skipped: u.skipped, ended: null } }
    case "second_failed": return p.second ? { ...p, second: { ...p.second, asking: "", ended: "failed" } } : p
    case "second_checked": return p.second ? { ...p, second: { ...p.second, ended: "used" } } : p
    case "done": return { ...p, done: true }
    case "failed": return { ...p, failed: u.error }
  }
}

/** What the steps came to, once they are gone from the page. "" if nothing was asked, because the answer was saved. */
export function sayHow(p: Progress) {
  if (p.ask?.seconds == null) return ""
  const second = p.second && ` Gemini got a second try at ${sayWhat(p.second)}${p.second.ended === "failed" ? ", but didn't answer" : ""}.`
  return `Gemini read the note in ${sayTime(p.ask.seconds)}. Code checked it in ${sayTime(p.checkSeconds)}.${second ?? ""}`
}

export type State = "later" | "now" | "done" | "stopped"
export const STEPS = ["Your note", "Asking Gemini", "Gemini answered", "Python checks each line", "Verdict"] as const

/** How each of the five steps stands. A step is "done" only because an update said so. */
export function states(p: Progress): State[] {
  const done = [p.lines !== null, p.ask?.seconds != null, p.ask?.seconds != null, p.check === "done", p.done]
  const now = done.indexOf(false)
  const ended = Boolean(p.failed) || p.stopped
  return done.map((is, n) => {
    if (is) return "done"
    if (n !== now) return "later"
    if (ended) return "stopped"
    // "Verdict" isn't under way while Gemini has its second try.
    return n === 4 && p.second && !p.second.ended ? "later" : "now"
  })
}

export const sayModel = (model: string) => model.replaceAll("-", "\u2011") // so that a name isn't split over two lines

export function sayTime(seconds: number) {
  if (seconds < 1) return "under a second"
  const whole = Math.round(seconds)
  return whole === 1 ? "1 second" : `${whole} seconds`
}

export function sayWhat({ blocked, skipped }: { blocked: number; skipped: number }) {
  const some = (n: number, what: string) => (n ? [`${n} ${what} ${n === 1 ? "line" : "lines"}`] : [])
  return [...some(blocked, "blocked"), ...some(skipped, "skipped")].join(" and ")
}

/** The latest thing that happened, for screen readers. */
export function say(p: Progress): string {
  if (p.stopped) return "Stopped."
  if (p.failed) return `Stopped. ${p.failed}`
  if (p.done) return ""
  const ask = p.second ?? p.ask
  if (ask?.asking) {
    const last = ask.missed.at(-1)
    return `${p.second ? "Second try. " : ""}${last ? `${last.model} ${last.why}. Trying` : "Asking"} ${ask.asking}.`
  }
  if (p.ask?.seconds != null) return `Gemini answered after ${sayTime(p.ask.seconds)}. Python is checking each line.`
  return "Sending the note."
}
