import type { Item, Kind, Note, Reading, Reminder } from "./api"

/**
 * One line of the demo.
 * passed: the API listed it under "accepted", so every check in checker.py found nothing wrong.
 * blocked: the API listed what failed. It doesn't say which other checks were fine.
 * skipped: the AI wrote nothing, so nothing was checked.
 */
export type Entry = {
  key: string
  status: "passed" | "blocked" | "skipped"
  kind: Kind | null
  /** The note's own words, or "" when the quote isn't in the note. */
  source: string
  plain: string | null
  /** The medicine's name, or "". */
  name: string
  planted: boolean
  problems: string[]
  stop: boolean
  date: string | null
  timing: Item["timing"]
  /** Only on a medicine that passed and isn't a planted mistake. */
  reminder: Reminder | null
}

/** A passed quote can run across parts of two lines, and then the API names no line. */
export const noSource = (entry: Entry) =>
  entry.status === "passed"
    ? "The quote is in the note, but the app can't point to one line. Check the original note."
    : "Not found in the note."

/** Code counts from the discharge date. Without a clear one it works out nothing, and never guesses. */
export const NO_DISCHARGE_DATE = "This note has no clear discharge date, so code worked out no follow-up dates."

export type Group = { title: string; help: boolean; entries: Entry[]; missing: string[] }

// app.py tidies skipped lines like this.
export const tidy = (line: string) => line.trim().replace(/\s+/g, " ").replace(/^[- ]+/, "")
// checker.py also drops "1." or "a)" from the front of a skipped line.
const NUMBERED = /^\(?(?:\d{1,2}|[a-z])[.)]\s+/i

const GROUPS: { kind: Kind; title: string; missing: string[] }[] = [
  { kind: "medicines", title: "Now", missing: ["medicines"] },
  { kind: "follow_ups", title: "Follow-up", missing: ["follow_up", "follow_up_date", "follow_up_reason"] },
  { kind: "warnings", title: "Get help if", missing: ["warnings"] },
]

export function toDemo(note: Note, reading: Reading) {
  const used = new Set<number>()

  function entry(kind: Kind, item: Item, problems: string[] | null, n: number): Entry {
    item.lines.forEach((line) => used.add(line))
    const source = item.lines.map((line) => tidy(note.lines[line])).join(" ")
    // A blocked follow-up keeps its date in the timeline only.
    const step = problems && kind === "follow_ups" ? reading.timeline.dated.find((s) => s.blocked && s.text === source) : null
    return {
      key: `${kind}-${problems ? "blocked" : "passed"}-${n}`,
      status: problems ? "blocked" : "passed",
      kind,
      source,
      plain: item.plain,
      name: item.name ?? "",
      planted: item.planted ?? false,
      problems: problems ?? [],
      stop: item.action === "stop",
      date: (step ?? item).date ?? null,
      timing: (step ?? item).timing ?? null,
      reminder: (!problems && !item.planted && item.reminder) || null,
    }
  }

  const groups: Group[] = GROUPS.map(({ kind, title, missing }) => {
    const passed = reading.accepted[kind].map((item, n) => ({ at: item.lines[0], entry: entry(kind, item, null, n) }))
    const blocked = reading.rejected
      .filter((r) => r.kind === kind)
      .map((r, n) => ({ at: r.item.lines[0], entry: entry(kind, r.item, r.problems, n) }))
    const entries = [...passed, ...blocked]
      .sort((a, b) => Number(b.entry.stop) - Number(a.entry.stop) || (a.at ?? Infinity) - (b.at ?? Infinity) || 0)
      .map((x) => x.entry)
    const gaps = reading.timeline.missing.filter((m) => missing.includes(m.code)).map((m) => m.text)
    if (!entries.length && !gaps.length) gaps.push("The AI found none. Check the original note.")
    return { title, help: kind === "warnings", entries, missing: [...new Set(gaps)] }
  })

  if (reading.skipped.length) {
    const entries = reading.skipped.map((source, n): Entry => {
      const line = note.lines.findIndex((l, i) => [tidy(l), tidy(l).replace(NUMBERED, "")].includes(source) && !used.has(i))
      if (line >= 0) used.add(line)
      return { key: `skipped-${n}`, status: "skipped", kind: null, source, plain: null, name: "", planted: false,
        problems: [], stop: false, date: null, timing: null, reminder: null }
    })
    // First, not last: a skipped "STOP" matters more than anything the AI did explain.
    groups.unshift({ title: "Not explained", help: false, entries, missing: [] })
  }

  // Everything else, such as the patient's name. A bare "Meds:" heading is replaced by "Now".
  const rest = note.lines.filter((line, n) => !used.has(n) && line.trim() && !/^(meds|medicines):$/i.test(line.trim()))
  return { groups, rest }
}

/** The same lines in time order. Dates and gaps come from timeline.py, not from the AI. */
export function toTimeline({ groups }: ReturnType<typeof toDemo>) {
  const of = (kind: Kind | null) => groups.flatMap((g) => g.entries).filter((e) => e.kind === kind)
  return {
    now: of("medicines"),
    dated: of("follow_ups").sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999")),
    help: of("warnings"),
    skipped: of(null),
  }
}

export function count({ accepted, rejected, skipped }: Reading) {
  const passed = Object.values(accepted).flat()
  const planted = [...passed, ...rejected.map((r) => r.item)].filter((i) => i.planted).length
  return { passed: passed.length, blocked: rejected.length, skipped: skipped.length, planted }
}

/** Gemini wrote no sentence at all, so there is nothing to check, only the note itself to show. */
export function isEmpty(reading: Reading) {
  const { passed, blocked } = count(reading)
  return passed + blocked === 0
}

/** The counts as one sentence, for screen readers. */
export function summary(reading: Reading) {
  const n = count(reading)
  let text = `${n.passed} ${n.passed === 1 ? "sentence" : "sentences"} passed the check, ${n.blocked || "none"} blocked.`
  if (n.planted) text += ` ${n.planted} ${n.planted === 1 ? "is a planted mistake" : "are planted mistakes"}, not written by the AI.`
  if (n.skipped) text += ` The AI skipped ${n.skipped} ${n.skipped === 1 ? "line" : "lines"}.`
  return text
}

/** The AI's own sentences. Planted ones are left out, because the AI didn't write them. */
function written(reading: Reading) {
  const items = [...Object.values(reading.accepted).flat(), ...reading.rejected.map((r) => r.item)]
  return items.filter((i) => !i.planted).map((i) => i.plain)
}

/** How many of the AI's sentences differ between two answers to the same note. */
export function countChanged(before: Reading, after: Reading) {
  const [old, now] = [written(before), written(after)]
  const added = now.filter((s) => !old.includes(s)).length
  const gone = old.filter((s) => !now.includes(s)).length
  return Math.max(added, gone)
}

/** Shown when the same note is decoded again, because a new answer often says the same thing. */
export function sayChanged(changed: number) {
  if (changed === 0) return "The wording is the same as last time. The AI is told to stay close to the note's own words."
  return `${changed === 1 ? "1 sentence is" : `${changed} sentences are`} worded differently from last time.`
}

export type Ask = { key: string; status: "blocked" | "skipped"; source: string; planted: boolean }

/** What to ask a pharmacist or clinic about. Only what was blocked, what was skipped and what timeline.py says is missing. */
export function toAsk({ groups }: ReturnType<typeof toDemo>, reading: Reading) {
  const lines = groups.flatMap((g) => g.entries).flatMap((e): Ask[] =>
    e.status === "passed" ? [] : [{ key: e.key, status: e.status, source: e.source, planted: e.planted }])
  return { lines, missing: [...new Set(reading.timeline.missing.map((m) => m.text))] }
}
