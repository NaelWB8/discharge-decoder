import assert from "node:assert/strict"
import test from "node:test"

import { cut, explainProblems, matchShorthand } from "./evidence.ts"

const marked = (text: string, patterns: RegExp[]) =>
  cut(text, patterns).filter((p) => p.marked).map((p) => p.text)

// The first four are the checker's real output for the planted mistakes.
test("limit dropped", () => {
  const e = explainProblems(["Numbers left out: 24 hour, 4 dose", "Left out 'a maximum'.", "Left out 'only if needed'."])
  assert.deepEqual(e.reasons, ['The sentence leaves out "only if needed", the maximum, 4 doses and 24 hours.'])
  assert.deepEqual(marked("Paracetamol 500 mg PO q6h PRN fever, max 4 doses in 24 hours.", e.inNote), ["PRN", "max", "4 doses", "24 hours"])
})

test("dose changed", () => {
  const e = explainProblems(["Numbers not in the note: 50 mg", "Numbers left out: 1 pill, 5 mg"])
  assert.deepEqual(e.reasons, ["The sentence leaves out 1 pill and 5 mg.", "The sentence adds 50 mg, which isn't in the note."])
  assert.deepEqual(marked("Amlodipine 5 mg tablet. Take 1 pill in the morning.", e.inNote), ["5 mg", "1 pill"])
  assert.deepEqual(marked("Take 50 mg of amlodipine in the morning.", e.inSentence), ["50 mg"])
})

test("stop turned into take", () => {
  const e = explainProblems(["Left out 'stop'."])
  assert.deepEqual(e.reasons, ['The sentence leaves out "stop".'])
  assert.deepEqual(marked("STOP ibuprofen.", e.inNote), ["STOP"])
})

test("date made up", () => {
  const e = explainProblems(["Numbers not in the note: 2027, 5"])
  assert.deepEqual(e.reasons, ["The sentence adds 5 and 2027, which aren't in the note."])
  assert.deepEqual(marked("See your GP on 5 January 2027.", e.inSentence), ["5", "2027"])
})

test("numbers hidden in shorthand are found", () => {
  const e = explainProblems(["Numbers left out: 3 time, 39 celsius, 5 day, 6 hour"])
  assert.deepEqual(marked("Amoxicillin PO TID q6h x 5 days, temp above 39 C.", e.inNote), ["TID", "q6h", "5 days", "39 C"])
})

test("a number inside a longer one is not marked", () => {
  const e = explainProblems(["Numbers left out: 5 mg"])
  assert.deepEqual(marked("Take 2.5 mg or 25 mg.", e.inNote), [])
})

test("reasons it doesn't know are kept word for word", () => {
  const odd = ["The quote is not in the note.", "Left out 'something new'.", "The note says stop, not take."]
  assert.deepEqual(explainProblems(odd).reasons, odd)
})

test("shorthand needs both sides", () => {
  const line = "Amoxicillin 500 mg PO TID x 5 days."
  const both = matchShorthand(line, "Take Amoxicillin 500 mg by mouth for 5 days.")
  assert.deepEqual(marked(line, both.inNote), ["PO", "x 5 days"])
})

test("cutting never changes the text", () => {
  const line = "Return to ED if SOB worsens or temp above 39 C."
  const { inNote } = matchShorthand(line, "Return to the emergency department if shortness of breath worsens or temperature is above 39 C.")
  assert.equal(cut(line, inNote).map((p) => p.text).join(""), line)
  assert.deepEqual(marked(line, inNote), ["ED", "SOB", "temp"])
})
