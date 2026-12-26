import assert from "node:assert/strict"
import test from "node:test"

import { cut, explainProblems, linkWords, matchShorthand } from "./evidence.ts"

const marked = (text: string, patterns: RegExp[]) =>
  cut(text, patterns).filter((p) => p.marked).map((p) => p.text)

// The first four are the checker's real output for the planted mistakes.
test("limit dropped", () => {
  const e = explainProblems(["Numbers left out: 24 hour, 4 dose", "Left out 'a maximum'.", "Left out 'only if needed'.", "Words left out: fever"])
  assert.deepEqual(e.reasons, ['The sentence leaves out "only if needed", the maximum, 4 doses, 24 hours and "fever".'])
  assert.deepEqual(marked("Paracetamol 500 mg PO q6h PRN fever, max 4 doses in 24 hours.", e.inNote), ["PRN", "fever", "max", "4 doses", "24 hours"])
})

test("dose changed", () => {
  const e = explainProblems(["Numbers not in the note: 50 mg", "Numbers left out: 1 pill, 5 mg"])
  assert.deepEqual(e.reasons, ["The sentence leaves out 1 pill and 5 mg.", "The sentence adds 50 mg, which isn't in the note."])
  assert.deepEqual(marked("Amlodipine 5 mg tablet. Take 1 pill in the morning.", e.inNote), ["5 mg", "1 pill"])
  assert.deepEqual(marked("Take 50 mg of amlodipine in the morning.", e.inSentence), ["50 mg"])
})

test("stop turned into take", () => {
  const e = explainProblems(["Left out 'stop'.", "Words not in the note: pain, stomach"])
  assert.deepEqual(e.reasons, ['The sentence leaves out "stop".', 'The sentence adds "pain" and "stomach", which aren\'t in the note.'])
  assert.deepEqual(marked("STOP ibuprofen.", e.inNote), ["STOP"])
  assert.deepEqual(marked("Take ibuprofen for stomach pain.", e.inSentence), ["stomach", "pain"])
})

test("date made up", () => {
  const e = explainProblems(["Dates not in the note: 5 January 2027"])
  assert.deepEqual(e.reasons, ["The sentence adds 5 January 2027, which isn't in the note."])
  assert.deepEqual(marked("See your GP on 5 January 2027.", e.inSentence), ["5 January 2027"])
})

test("shorthand behind a missing key word is found", () => {
  const e = explainProblems(["Left out 'under the tongue'.", "Left out 'for now'.", "Numbers left out: 2 time"])
  assert.deepEqual(marked("HOLD lorazepam 1 mg SL BD", e.inNote), ["HOLD", "SL", "BD"])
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

const pairs = (line: string, plain: string, name?: string) => {
  const both = linkWords(line, plain, name)
  // Linking must never change a word on either side.
  assert.equal(both.note.map((p) => p.text).join(""), line)
  assert.equal(both.plain.map((p) => p.text).join(""), plain)
  return both.plain.filter((p) => p.link !== null).map((p) => {
    const note = both.note.filter((n) => n.link === p.link)
    assert.equal(note.length, 1)
    assert.equal(note[0].text, p.other)
    return [p.other, p.text]
  })
}

test("each piece of shorthand is linked to its own words", () => {
  assert.deepEqual(
    pairs("Paracetamol 500 mg PO q6h PRN fever, max 4 doses in 24 hours.",
      "Take Paracetamol 500 mg by mouth every 6 hours only if needed for fever, no more than 4 doses in 24 hours.", "Paracetamol"),
    [["Paracetamol", "Paracetamol"], ["500 mg", "500 mg"], ["PO", "by mouth"], ["q6h", "every 6 hours"], ["PRN", "only if needed"],
      ["max", "no more than"], ["4 doses", "4 doses"], ["24 hours", "24 hours"]]
  )
})

test("numbers and key words are linked without shorthand, whatever the order", () => {
  assert.deepEqual(
    pairs("Amlodipine 5 mg tablet. Take 1 pill in the morning.", "Take 1 pill of Amlodipine 5 mg in the morning.", "Amlodipine"),
    [["1 pill", "1 pill"], ["Amlodipine", "Amlodipine"], ["5 mg", "5 mg"], ["morning", "morning"]]
  )
  assert.deepEqual(
    pairs("Omeprazole 20 mg PO once daily before breakfast x 14 days.", "Take omeprazole 20 mg by mouth once a day before breakfast for 14 days.", "Omeprazole")
      .filter(([a, b]) => a !== b),
    [["Omeprazole", "omeprazole"], ["PO", "by mouth"], ["once daily", "once a day"], ["x 14 days", "for 14 days"]]
  )
})

test("nothing is linked when it is unclear or missing", () => {
  assert.deepEqual(pairs("Take 5 mg, then 5 mg.", "Take 5 mg."), [])
  assert.deepEqual(pairs("Amoxicillin PO TID.", "Take it with water."), [])
  assert.deepEqual(pairs("Take 25 mg.", "Take 5 mg."), [])
})

test("a name with odd characters is matched as written", () => {
  assert.deepEqual(pairs("Co-codamol (30.500) tablet", "Take co-codamol (30.500)", "Co-codamol (30.500"), [["Co-codamol (30.500", "co-codamol (30.500"]])
})
