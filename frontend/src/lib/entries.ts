import type { Item, Kind, Note, Reading } from "./api"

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
  planted: boolean
  problems: string[]
  stop: boolean
  date: string | null
  timing: Item["timing"]
}

/** A passed quote can run across parts of two lines, and then the API names no line. */
export const noSource = (entry: Entry) =>
  entry.status === "passed"
    ? "The quote is in the note, but the app can't point to one line. Check the original note."
    : "Not found in the note."

export type Group = { title: string; help: boolean; entries: Entry[]; missing: string[] }

// app.py tidies skipped lines like this.
export const tidy = (line: string) => line.trim().replace(/\s+/g, " ").replace(/^[- ]+/, "")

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
      planted: item.planted ?? false,
      problems: problems ?? [],
      stop: item.action === "stop",
      date: (step ?? item).date ?? null,
      timing: (step ?? item).timing ?? null,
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
      const line = note.lines.findIndex((l, i) => tidy(l) === source && !used.has(i))
      if (line >= 0) used.add(line)
      return { key: `skipped-${n}`, status: "skipped", kind: null, source, plain: null, planted: false,
        problems: [], stop: false, date: null, timing: null }
    })
    groups.push({ title: "Not explained", help: false, entries, missing: [] })
  }

  // Everything else, such as the patient's name. A bare "Meds:" heading is replaced by "Now".
  const rest = note.lines.filter((line, n) => !used.has(n) && line.trim() && !/^(meds|medicines):$/i.test(line.trim()))
  return { groups, rest }
}
