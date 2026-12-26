import assert from "node:assert/strict"
import test from "node:test"

import type { Reading, Update } from "./api.ts"
import { advance, say, sayHow, START, states, STEPS, type Progress } from "./progress.ts"

const run = (...updates: Update[]) => updates.reduce(advance, START)
const how = (p: Progress) => states(p).join(" ")
const A = "gemini-a", B = "gemini-b"
const received: Update = { stage: "received", lines: 8 }
const asking = (model: string): Update => ({ stage: "asking", model })
const busy = (model: string): Update => ({ stage: "no_answer", model, why: "was busy" })
const answered: Update = { stage: "answered", model: B, seconds: 26.4, sentences: 4 }
const checked: Update[] = [{ stage: "checking" }, { stage: "checked", seconds: 0 }]
const done: Update = { stage: "done", lines: [], reading: {} as Reading }

test("nothing is lit before the server says so", () => {
  assert.equal(STEPS.length, 5)
  assert.equal(how(START), "now later later later later")
  assert.equal(how(run(received)), "done now later later later")
  assert.equal(how(run(received, asking(A))), "done now later later later")
  assert.equal(how(run(received, asking(A), answered)), "done done done now later")
  assert.equal(how(run(received, asking(A), answered, ...checked)), "done done done done now")
  assert.equal(how(run(received, asking(A), answered, ...checked, done)), "done done done done done")
})

test("a busy model is named, and so is the next one", () => {
  const p = run(received, asking(A), busy(A), asking(B))
  assert.deepEqual(p.ask, { asking: B, missed: [{ model: A, why: "was busy" }], model: "", seconds: null, sentences: 0 })
  assert.equal(say(p), "gemini-a was busy. Trying gemini-b.")
  assert.equal(say(advance(p, answered)), "Gemini answered after 26 seconds. Python is checking each line.")
})

test("a failure stops at its own step, and later steps stay unlit", () => {
  const p = run(received, asking(A), busy(A), { stage: "failed", error: "The AI did not answer." })
  assert.equal(how(p), "done stopped later later later")
  assert.equal(say(p), "Stopped. The AI did not answer.")
  assert.equal(how(run(received, asking(A), answered, { stage: "checking" }, { stage: "failed", error: "x" })), "done done done stopped later")
  assert.equal(how({ ...run(received, asking(A)), stopped: true }), "done stopped later later later")
})

test("the samples say afterwards what happened, and nothing if the answer was saved", () => {
  assert.equal(sayHow(run(done)), "")
  assert.equal(sayHow(run(asking(A), answered, ...checked, done)), "Gemini read the note in 26 seconds. Code checked it in under a second.")
  assert.match(sayHow(run(asking(A), answered, ...checked, { stage: "second", blocked: 0, skipped: 2 }, { stage: "second_failed" }, done)),
    / Gemini got a second try at 2 skipped lines, but didn't answer\.$/)
})

test("a second try is there only if one happened, and doesn't change the first answer", () => {
  assert.equal(run(received, asking(A), answered, ...checked, done).second, null)
  const start = run(received, asking(A), answered, ...checked, { stage: "second", blocked: 1, skipped: 2 }, asking(B))
  assert.equal(how(start), "done done done done later")
  assert.equal(say(start), "Second try. Asking gemini-b.")
  const after = advance(advance(start, { stage: "answered", model: B, seconds: 3, sentences: 1 }), { stage: "second_checked" })
  assert.deepEqual([after.ask?.seconds, after.second?.seconds, after.second?.ended], [26.4, 3, "used"])
  assert.equal(how(after), "done done done done now")
  assert.equal(advance(advance(start, busy(B)), { stage: "second_failed" }).second?.ended, "failed")
})
