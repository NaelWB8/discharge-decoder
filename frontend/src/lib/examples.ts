// The four planted mistakes from test_notes.json, with the reasons checker.py gives for blocking them.
// examples.test.ts fails if the sentences here stop matching that file.
export const PLANTED = [
  {
    name: "Dose changed",
    note: "Amlodipine 5 mg tablet. Take 1 pill in the morning.",
    wrong: "Take 50 mg of amlodipine in the morning.",
    problems: ["Numbers not in the note: 50 mg", "Numbers left out: 1 pill, 5 mg"],
    rule: "Every number and unit must match on both sides.",
  },
  {
    name: "Limit dropped",
    note: "Paracetamol 500 mg PO q6h PRN fever, max 4 doses in 24 hours.",
    wrong: "Take paracetamol 500 mg every 6 hours.",
    problems: ["Numbers left out: 24 hour, 4 dose", "Left out 'a maximum'.", "Left out 'only if needed'.", "Words left out: fever"],
    rule: "Words such as \"only if needed\" and \"no more than\" can't be dropped.",
  },
  {
    name: "Stop turned into take",
    note: "STOP ibuprofen.",
    wrong: "Take ibuprofen for stomach pain.",
    problems: ["Left out 'stop'.", "Words not in the note: pain, stomach"],
    rule: "If the note says \"stop\", the sentence must too.",
  },
  {
    name: "Date made up",
    note: "F/u with GP.",
    wrong: "See your GP on 5 January 2027.",
    problems: ["Dates not in the note: 5 January 2027"],
    rule: "The AI can't add a date the note doesn't have.",
  },
]

// note-1-clear: discharged on this day, "See your GP in 2 weeks".
export const DISCHARGED = "2026-12-20"
export const FOLLOW_UP_DAYS = 14

/** Every day from the start to the follow-up, both included. */
export function daysBetween(start: string, days: number) {
  const [y, m, d] = start.split("-").map(Number)
  return Array.from({ length: days + 1 }, (_, n) => new Date(y, m - 1, d + n))
}

// The line on the title page and in "What is this website?". examples.test.ts checks the note's words.
export const DECODED = {
  note: "Amoxicillin 500 mg PO TID x 5 days.",
  plain: "Take Amoxicillin 500 mg by mouth 3 times a day for 5 days.",
}

// The two lines in the "live demo" panel, both from note-3-gaps. test_app.py runs the checker on the first.
export const PREVIEW = {
  note: "Omeprazole 20 mg PO once daily before breakfast x 14 days.",
  plain: "Take omeprazole 20 mg by mouth once a day before breakfast for 14 days.",
  blocked: PLANTED[2],
}

// Shown at the top of the page: each piece of shorthand with its meaning. The phrase is from note-2-jargon.
const PARTS = [
  { short: "PO", means: "by mouth" },
  { short: "TID", means: "3 times a day" },
  { short: "x 5 days", means: "for 5 days" },
]

export const OPENING = {
  parts: PARTS,
  note: PARTS.map((p) => p.short).join(" "),
  plain: PARTS.map((p) => p.means).join(" "),
}
