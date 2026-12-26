import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"

import { DECODED, DISCHARGED, FOLLOW_UP_DAYS, OPENING, PLANTED, PREVIEW, daysBetween } from "./examples.ts"

const file = JSON.parse(readFileSync(new URL("../../../test_notes.json", import.meta.url), "utf8"))

test("the examples are the planted mistakes in test_notes.json", () => {
  const bad = file.bad_outputs_the_checker_must_reject as { note_id: string; bad_output: string }[]
  assert.deepEqual(PLANTED.map((p) => p.wrong), bad.map((b) => b.bad_output))
  PLANTED.forEach((p, n) => {
    const note = file.notes.find((x: { id: string }) => x.id === bad[n].note_id)
    assert.ok(note.text.includes(p.note), p.note)
  })
})

test("the calendar ends on the follow-up date in test_notes.json", () => {
  const [note] = file.notes
  const [follow] = note.expected.follow_ups
  assert.equal(note.discharge_date, DISCHARGED)
  assert.equal(follow.offset_days, FOLLOW_UP_DAYS)
  const last = daysBetween(DISCHARGED, FOLLOW_UP_DAYS).at(-1)!
  const [y, m, d] = follow.calculated_date.split("-").map(Number)
  assert.deepEqual([last.getFullYear(), last.getMonth() + 1, last.getDate()], [y, m, d])
})

test("the opening phrase is in the sample note, and its plain version is what the notes file expects", () => {
  const note = file.notes.find((n: { id: string }) => n.id === "note-2-jargon")
  const [medicine] = note.expected.medicines
  assert.ok(medicine.quote.includes(OPENING.note))
  const expected = `${medicine.directions} for ${medicine.duration}`.replace(",", "").replace("three", "3")
  assert.equal(OPENING.plain, expected)
})

test("the decoded line on the title page is in the sample note", () => {
  const note = file.notes.find((n: { id: string }) => n.id === "note-2-jargon")
  assert.ok(note.text.includes(DECODED.note))
})

test("both lines in the live demo panel are from one sample note", () => {
  const note = file.notes.find((n: { id: string }) => n.id === "note-3-gaps")
  assert.ok(note.text.includes(PREVIEW.note))
  assert.ok(note.text.includes(PREVIEW.blocked.note))
})
