import assert from "node:assert/strict"
import test from "node:test"

import type { Item, Note, Reading } from "./api.ts"
import { followUpLink, medicineLink } from "./calendar.ts"
import { toDemo } from "./entries.ts"

const note: Note = { id: "n", title: "", lines: ["Amoxicillin 500 mg PO TID x 5 days.", "F/u GP in 1 week."] }
const item = (line: number, more: Partial<Item>): Item => ({ lines: [line], quote: "", plain: "x", ...more })
const reading = (medicine: Partial<Item>, followUp: Partial<Item> = {}): Reading => ({
  model: "m", discharged: "2026-12-21", rejected: [], timeline: { dated: [], missing: [] }, skipped: [],
  accepted: { medicines: [item(0, { name: "Amoxicillin", ...medicine })], follow_ups: [item(1, followUp)], warnings: [] },
})
const entries = (r: Reading) => toDemo(note, r).groups.flatMap((g) => g.entries)
const query = (url: string | null) => new URL(url!).searchParams

test("a medicine repeats daily for as many days as the note says, at the chosen time", () => {
  const [medicine] = entries(reading({}))
  const url = medicineLink(medicine, { times: 3, days: 5 }, "2026-12-21", "14:30", 2)
  assert.ok(url.startsWith("https://calendar.google.com/calendar/render?"))
  const q = query(url)
  assert.equal(q.get("action"), "TEMPLATE")
  assert.equal(q.get("text"), "Demo note: Amoxicillin (2 of 3 each day)")
  assert.equal(q.get("dates"), "20261221T143000/20261221T144500")
  assert.equal(q.get("recur"), "RRULE:FREQ=DAILY;COUNT=5")
  assert.match(q.get("details")!, /Amoxicillin 500 mg PO TID x 5 days\./)
  assert.match(q.get("details")!, /Not medical advice/)
})

test("with no end in the note, no end is made up", () => {
  const [medicine] = entries(reading({}))
  const q = query(medicineLink(medicine, { times: 1, days: null }, "2026-12-31", "23:50", 1))
  assert.equal(q.get("recur"), "RRULE:FREQ=DAILY")
  assert.equal(q.get("text"), "Demo note: Amoxicillin")
  assert.equal(q.get("dates"), "20261231T235000/20270101T000500")
})

test("a follow-up is an all-day event, and one with no date gets no link", () => {
  const [, dated] = entries(reading({}, { date: "2026-12-31" }))
  assert.equal(query(followUpLink(dated)).get("dates"), "20261231/20270101")
  assert.match(query(followUpLink(dated)).get("details")!, /isn't a booked appointment/)
  const [, undated] = entries(reading({}, { date: null }))
  assert.equal(followUpLink(undated), null)
})

test("a planted mistake never gets a reminder", () => {
  const reminder = { times: 3, days: 5 }
  assert.deepEqual(entries(reading({ reminder }))[0].reminder, reminder)
  assert.equal(entries(reading({ reminder, planted: true }))[0].reminder, null)
})
