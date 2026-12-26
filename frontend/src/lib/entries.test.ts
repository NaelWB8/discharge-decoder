import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"

import type { Item, Note, Reading } from "./api.ts"
import { count, summary, tidy, toDemo, toTimeline, countChanged, sayRenewed } from "./entries.ts"

type TestNote = { id: string; text: string }
const file = JSON.parse(readFileSync(new URL("../../../test_notes.json", import.meta.url), "utf8")) as { notes: TestNote[] }
const note = (n: number): Note => ({ id: file.notes[n].id, title: "", lines: file.notes[n].text.split("\n") })
const item = (lines: number[], plain: string, more: Partial<Item> = {}): Item => ({ lines, plain, quote: "", ...more })
const reading = (more: Partial<Reading>): Reading => ({
  model: "test", discharged: null, accepted: { medicines: [], follow_ups: [], warnings: [] }, rejected: [],
  timeline: { dated: [], missing: [] }, skipped: [], ...more,
})

/** Every line must be on screen somewhere, whatever the AI did. */
function assertNothingLost(n: Note, r: Reading) {
  const { groups, rest } = toDemo(n, r)
  const shown = [...rest.map(tidy), ...groups.flatMap((g) => g.entries.map((e) => e.source))].join("\n")
  for (const line of n.lines) if (!/^meds:$/i.test(line)) assert.ok(shown.includes(tidy(line)), `lost: ${line}`)
}

test("blocked and skipped lines keep the note's own words, and skipped ones come first", () => {
  const n = note(2)
  const r = reading({
    accepted: { medicines: [item([6], "Take omeprazole.")], follow_ups: [], warnings: [] },
    rejected: [{ kind: "medicines", item: item([5], "Take ibuprofen.", { action: "stop" }), problems: ["Left out 'stop'."] }],
    skipped: ["Atorvastatin 20 mg tablet. Take 1 pill at bedtime.", "F/u with GP."],
  })
  const { groups } = toDemo(n, r)
  assert.deepEqual(groups[1].entries.map((e) => [e.status, e.source]), [
    ["blocked", "STOP ibuprofen."],
    ["passed", "Omeprazole 20 mg PO once daily before breakfast x 14 days."],
  ])
  assert.deepEqual(groups[0].entries.map((e) => [e.status, e.source]), [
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

test("the timeline keeps every line, sorts dates and puts undated follow-ups last", () => {
  const n = note(2)
  const r = reading({
    accepted: { medicines: [item([6], "Take omeprazole.")], warnings: [item([9], "Return if.")],
      follow_ups: [item([8], "See your GP.", { timing: "none" }), item([7], "Scan.", { date: "2026-12-30", timing: "date" })] },
    rejected: [{ kind: "medicines", item: item([5], "Take ibuprofen.", { action: "stop", planted: true }), problems: ["Left out 'stop'."] }],
    skipped: ["Return to ED if black stools or vomiting blood."],
    timeline: { dated: [], missing: [{ code: "a", text: "No date." }, { code: "a", text: "No date." }] },
  })
  const demo = toDemo(n, r)
  const t = toTimeline(demo, r)
  assert.deepEqual(t.now.map((e) => e.source)[0], "STOP ibuprofen.")
  assert.deepEqual(t.dated.map((e) => e.plain), ["Scan.", "See your GP."])
  assert.deepEqual(t.missing, ["No date."])
  const placed = [...t.now, ...t.dated, ...t.help, ...t.skipped]
  assert.equal(placed.length, demo.groups.flatMap((g) => g.entries).length)
})

test("counts say how many mistakes were planted", () => {
  const r = reading({
    accepted: { medicines: [item([6], "a")], follow_ups: [], warnings: [] },
    rejected: [
      { kind: "medicines", item: item([5], "b", { planted: true }), problems: ["x"] },
      { kind: "medicines", item: item([7], "c"), problems: ["x"] },
    ],
  })
  assert.deepEqual(count(r), { passed: 1, blocked: 2, skipped: 0, planted: 1 })
  assert.equal(summary(r), "1 sentence passed the check, 2 blocked. 1 is a planted mistake, not written by the AI.")
})

test("a new answer says whether the wording changed", () => {
  const item = (plain: string, planted = false) => ({ plain, quote: "", lines: [], planted })
  const reading = (accepted: string[], planted: string[] = []): Reading => ({
    model: "m",
    discharged: null,
    accepted: { medicines: accepted.map((s) => item(s)), follow_ups: [], warnings: [] },
    rejected: planted.map((s) => ({ kind: "medicines", item: item(s, true), problems: ["x"] })),
    timeline: { dated: [], missing: [] },
    skipped: [],
  })
  assert.equal(countChanged(reading(["a", "b"]), reading(["b", "a"])), 0)
  assert.equal(countChanged(reading(["a", "b"]), reading(["a", "c"])), 1)
  assert.equal(countChanged(reading(["a", "b"]), reading(["a"])), 1)
  assert.equal(countChanged(reading(["a"], ["p"]), reading(["a"], ["q"])), 0)

  const at = "14:32:05"
  assert.match(sayRenewed("m", { at, seconds: 15.2, changed: 0 }), /^New answer from m at 14:32:05, after 15 seconds\. The wording is the same/)
  assert.match(sayRenewed("m", { at, seconds: 1.2, changed: 1 }), /after 1 second\. 1 sentence is worded differently from before\.$/)
  assert.match(sayRenewed("m", { at, seconds: 0.2, changed: 3 }), /after less than a second\. 3 sentences are/)
  assert.equal(sayRenewed("m", { at, seconds: 8, changed: null }), "New answer from m at 14:32:05, after 8 seconds.")
})
