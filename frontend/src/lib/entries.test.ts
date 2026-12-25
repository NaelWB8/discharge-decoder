import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"

import type { Item, Note, Reading } from "./api.ts"
import { tidy, toDemo } from "./entries.ts"

type TestNote = { id: string; text: string }
const file = JSON.parse(readFileSync(new URL("../../../test_notes.json", import.meta.url), "utf8")) as { notes: TestNote[] }
const note = (n: number): Note => ({ id: file.notes[n].id, title: "", lines: file.notes[n].text.split("\n") })
const item = (lines: number[], plain: string, more: Partial<Item> = {}): Item => ({ lines, plain, quote: "", ...more })
const reading = (more: Partial<Reading>): Reading => ({
  model: "test", accepted: { medicines: [], follow_ups: [], warnings: [] }, rejected: [],
  timeline: { dated: [], missing: [] }, skipped: [], ...more,
})

/** Every line must be on screen somewhere, whatever the AI did. */
function assertNothingLost(n: Note, r: Reading) {
  const { groups, rest } = toDemo(n, r)
  const shown = [...rest.map(tidy), ...groups.flatMap((g) => g.entries.map((e) => e.source))].join("\n")
  for (const line of n.lines) if (!/^meds:$/i.test(line)) assert.ok(shown.includes(tidy(line)), `lost: ${line}`)
}

test("blocked and skipped lines keep the note's own words", () => {
  const n = note(2)
  const r = reading({
    accepted: { medicines: [item([6], "Take omeprazole.")], follow_ups: [], warnings: [] },
    rejected: [{ kind: "medicines", item: item([5], "Take ibuprofen.", { action: "stop" }), problems: ["Left out 'stop'."] }],
    skipped: ["Atorvastatin 20 mg tablet. Take 1 pill at bedtime.", "F/u with GP."],
  })
  const { groups } = toDemo(n, r)
  assert.deepEqual(groups[0].entries.map((e) => [e.status, e.source]), [
    ["blocked", "STOP ibuprofen."],
    ["passed", "Omeprazole 20 mg PO once daily before breakfast x 14 days."],
  ])
  assert.deepEqual(groups.at(-1)!.entries.map((e) => [e.status, e.source]), [
    ["skipped", "Atorvastatin 20 mg tablet. Take 1 pill at bedtime."],
    ["skipped", "F/u with GP."],
  ])
  assertNothingLost(n, r)
})

test("nothing is lost when the AI returns nothing at all", () => {
  for (const n of [note(0), note(1), note(2)]) assertNothingLost(n, reading({}))
})

test("only accepted items are passed", () => {
  const r = reading({ rejected: [{ kind: "warnings", item: item([], "Rest well."), problems: ["The quote is not in the note."] }], skipped: ["F/u with GP."] })
  assert.ok(toDemo(note(2), r).groups.flatMap((g) => g.entries).every((e) => e.status !== "passed"))
})

test("a blocked follow-up keeps the date worked out by code", () => {
  const r = reading({
    rejected: [{ kind: "follow_ups", item: item([7], "See your GP in 2 weeks."), problems: ["Numbers left out: 1 week"] }],
    timeline: { dated: [{ text: "F/u GP in 1 week.", blocked: true, date: "2026-12-28", timing: "date" }], missing: [] },
  })
  assert.equal(toDemo(note(1), r).groups[1].entries[0].date, "2026-12-28")
})
