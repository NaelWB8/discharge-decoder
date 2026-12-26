// Turns the checker's reasons into plain words, and finds the matching words in the note.
// The names and wording come from checker.py. Anything not recognised here is shown exactly as
// the checker wrote it, so a reason is never lost.

/** How each shorthand or key word can appear in a note. Keys are the names in checker.py's MEANINGS. */
const KEYWORDS: Record<string, string> = {
  "only if needed": "prn|(?:only )?(?:if|as|when) (?:needed|required)",
  "a maximum": "max(?:imum)?|no more than|not more than|at most|up to",
  stop: "stop(?:ping)?|discontinue|cease|do not take|don't take",
  before: "before",
  after: "after",
  "with food": "with (?:food|meals?)",
  morning: "morning|mane|om",
  night: "night|bedtime|nocte|nightly|qhs|hs",
  above: "above|over|higher than|more than",
  below: "below|under|lower than|less than",
  daily: "(?:once )?(?:daily|a day|per day)|(?:[a-z]+ times? )?(?:a|per) day|every day|[bt]i?d|q[id]d|[tq]ds|od|qd",
  "at least": "at least|minimum",
  "for now": "hold|held|withhold|for now|until",
  weekly: "(?:once )?(?:weekly|a week|per week|every week)",
  monthly: "(?:once )?(?:monthly|a month|per month|every month)",
  afternoon: "afternoon",
  evening: "evening",
  "by mouth": "by mouth|po|orally|oral",
  "under the tongue": "under (?:the|your) tongue|sl|sublingual",
  "under the skin": "under (?:the|your) skin|sc|subcut",
  "into a muscle": "into (?:a|the|your) muscle|im",
  "into a vein": "into (?:a|the|your) vein|iv",
  "into the rectum": "into (?:the|your) rectum|pr",
  injection: "inject(?:ion)?",
  inhaled: "inhaled?|breathe in|puffs?|inhaler",
  "do not stop": "do not stop|don't stop|never stop",
  not: "not|don't|no|avoid|never|without|cannot|can't",
}

/** How each unit in checker.py's UNITS can be written after a number. */
const UNITS: Record<string, string> = {
  pill: "(?:pill|tab(?:let)?)s?",
  celsius: "(?:°\\s*c?|c|degrees?(?: celsius| c)?)",
  hour: "hours?",
  day: "days?",
  week: "weeks?",
  month: "months?",
  time: "times?",
  dose: "doses?",
  mcg: "(?:mcg|ug|micrograms?)",
  mg: "(?:mg|milligrams?)",
  g: "(?:g|grams?)",
  fahrenheit: "(?:°\\s*)?(?:f|fahrenheit)",
  minute: "min(?:ute)?s?",
  year: "years?",
  unit: "units?|iu",
  capsule: "cap(?:sule)?s?",
  puff: "puffs?",
  drop: "drops?",
  spray: "sprays?",
  patch: "patch(?:es)?",
}

const SPECIAL: Record<string, string> = {
  "2 time": "bi?d|twice",
  "3 time": "tid|tds",
  "4 time": "qid|qds",
}

const WORDS = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"]

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

const whole = (source: string) => new RegExp(`(?<![\\w.])(?:${source})(?!\\w)`, "i")

function quantityPattern(quantity: string) {
  const [number, unit = ""] = quantity.split(" ")
  const digits = [number.replace(".", "\\."), WORDS[Number(number)]].filter(Boolean).join("|")
  const ways = [`(?:${digits})${unit ? `\\s*${UNITS[unit] ?? unit}` : ""}`]
  if (SPECIAL[quantity]) ways.push(SPECIAL[quantity])
  if (unit === "hour") ways.push(`q${number}h`)
  if (unit === "day") ways.push(`${number}/7`)
  if (unit === "week") ways.push(`${number}/52`)
  return whole(ways.join("|"))
}

const COUNTED = new Set("pill hour day week month year minute time dose unit capsule puff drop spray patch".split(" "))

function sayQuantity(quantity: string) {
  const [number, unit = ""] = quantity.split(" ")
  if (unit === "celsius") return `${number} C`
  if (unit === "fahrenheit") return `${number} F`
  const plural = number !== "1" && COUNTED.has(unit)
  const name = unit === "patch" && plural ? "patche" : unit
  return `${number} ${name}${plural ? "s" : ""}`.trim()
}

const sayKeyword = (name: string) => (name === "a maximum" ? "the maximum" : `"${name}"`)

const list = (parts: string[]) =>
  parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`

const byNumber = (a: string, b: string) => parseFloat(a) - parseFloat(b)

export type Evidence = {
  /** Whole sentences saying why it was blocked. */
  reasons: string[]
  /** Words in the note that the sentence left out. */
  inNote: RegExp[]
  /** Words in the blocked sentence that the note doesn't have. */
  inSentence: RegExp[]
}

export function explainProblems(problems: string[]): Evidence {
  const missing: string[] = []
  const added: string[] = []
  const other: string[] = []
  const inNote: RegExp[] = []
  const inSentence: RegExp[] = []

  for (const problem of problems) {
    const numbers = problem.match(/^Numbers (left out|not in the note): (.+)$/)
    const words = problem.match(/^(Words|Dates) (left out|not in the note): (.+)$/)
    const word = problem.match(/^(Left out|Added) '(.+)'\.$/)
    if (numbers) {
      const left = numbers[1] === "left out"
      for (const q of numbers[2].split(", ").sort(byNumber)) {
        ;(left ? missing : added).push(sayQuantity(q))
        ;(left ? inNote : inSentence).push(quantityPattern(q))
      }
    } else if (words) {
      const left = words[2] === "left out"
      for (const w of words[3].split(", ")) {
        ;(left ? missing : added).push(words[1] === "Dates" ? w : `"${w}"`)
        ;(left ? inNote : inSentence).push(whole(escape(w)))
      }
    } else if (word && KEYWORDS[word[2]]) {
      const left = word[1] === "Left out"
      ;(left ? missing : added).unshift(sayKeyword(word[2]))
      ;(left ? inNote : inSentence).push(whole(KEYWORDS[word[2]]))
    } else {
      other.push(problem)
    }
  }

  const reasons = [...other]
  if (added.length) {
    reasons.unshift(`The sentence adds ${list(added)}, which ${added.length > 1 ? "aren't" : "isn't"} in the note.`)
  }
  if (missing.length) {
    reasons.unshift(`The sentence leaves out ${list(missing)}.`)
  }
  return { reasons, inNote, inSentence }
}

/** Shorthand, and the plain words that replace it. */
const SHORTHAND: [RegExp, RegExp][] = [
  [whole("po"), whole("by mouth")],
  [whole("q\\d+h"), whole("every \\d+ hours")],
  [whole("prn"), whole("(?:only )?(?:if|as|when) needed")],
  [whole("bi?d"), whole("(?:2|two) times (?:a day|daily)|twice (?:a day|daily)")],
  [whole("tid|tds"), whole("(?:3|three) times (?:a day|daily)")],
  [whole("qid|qds"), whole("(?:4|four) times (?:a day|daily)")],
  [whole("x \\d+ days"), whole("for \\d+ days")],
  [whole("max"), whole("no more than|(?:a )?maximum(?: of)?|up to")],
  [whole("f/u"), whole("follow[- ]up(?: visit)?|see")],
  [whole("ed"), whole("(?:the )?emergency (?:department|room)")],
  [whole("sob"), whole("(?:your )?(?:shortness of breath|breathlessness)")],
  [whole("temp"), whole("(?:your )?temperature")],
]

/** Only the pairs where both sides really contain the words. */
export function matchShorthand(line: string, plain: string) {
  const pairs = SHORTHAND.filter(([short, long]) => short.test(line) && long.test(plain))
  return { inNote: pairs.map((p) => p[0]), inSentence: pairs.map((p) => p[1]) }
}

type Span = { start: number; end: number }

/** The only place the words appear, or null. Two places would leave it unclear which one is meant. */
function findOnce(text: string, pattern: RegExp): Span | null {
  const found = [...text.matchAll(new RegExp(pattern.source, "gi"))]
  return found.length === 1 ? { start: found[0].index, end: found[0].index + found[0][0].length } : null
}

/** The unit names above, plus those that are only ever written one way. */
const ANY_UNIT = new RegExp(`(?<![\\w.])(\\d+(?:\\.\\d+)?)\\s*(${[...Object.values(UNITS), "ml"].join("|")})(?!\\w)`, "gi")

function quantitiesIn(line: string) {
  return [...line.matchAll(ANY_UNIT)].map(([, number, written]) => {
    const unit = Object.keys(UNITS).find((u) => new RegExp(`^(?:${UNITS[u]})$`, "i").test(written))
    return quantityPattern(`${number} ${unit ?? written.toLowerCase()}`)
  })
}

export type LinkedPiece = { text: string; /** The same number on both sides. */ link: number | null; /** The words on the other side. */ other: string }

/**
 * Pairs up words in the note line and the plain sentence: shorthand, numbers with units, the checker's key words, and
 * the medicine's name. Code finds the pairs from fixed lists. Anything it isn't sure of is left unpaired.
 */
export function linkWords(line: string, plain: string, name = "") {
  const ways: [RegExp, RegExp][] = [
    ...SHORTHAND,
    ...quantitiesIn(line).map((p): [RegExp, RegExp] => [p, p]),
    ...Object.values(KEYWORDS).map((k): [RegExp, RegExp] => [whole(k), whole(k)]),
    ...(name ? [[whole(escape(name)), whole(escape(name))] as [RegExp, RegExp]] : []),
  ]
  const pairs: { note: Span; plain: Span }[] = []
  const free = (side: "note" | "plain", s: Span) => pairs.every((p) => s.end <= p[side].start || s.start >= p[side].end)
  for (const [inNote, inPlain] of ways) {
    const a = findOnce(line, inNote)
    const b = findOnce(plain, inPlain)
    if (a && b && free("note", a) && free("plain", b)) pairs.push({ note: a, plain: b })
  }
  pairs.sort((a, b) => a.plain.start - b.plain.start)

  const pieces = (text: string, side: "note" | "plain", otherText: string, otherSide: "note" | "plain") => {
    const out: LinkedPiece[] = []
    let at = 0
    const spans = pairs.map((p, link) => ({ ...p[side], link, other: otherText.slice(p[otherSide].start, p[otherSide].end) }))
    for (const { start, end, link, other } of spans.sort((a, b) => a.start - b.start)) {
      if (start > at) out.push({ text: text.slice(at, start), link: null, other: "" })
      out.push({ text: text.slice(start, end), link, other })
      at = end
    }
    if (at < text.length) out.push({ text: text.slice(at), link: null, other: "" })
    return out
  }
  return { note: pieces(line, "note", plain, "plain"), plain: pieces(plain, "plain", line, "note") }
}

/** Cut text into marked and unmarked pieces. Overlapping matches keep the earlier, longer one. */
export function cut(text: string, patterns: RegExp[]) {
  const spans = patterns
    .map((p) => text.match(p))
    .filter((m) => m !== null)
    .map((m) => ({ start: m.index!, end: m.index! + m[0].length }))
    .sort((a, b) => a.start - b.start || b.end - a.end)
  const pieces: { text: string; marked: boolean }[] = []
  let at = 0
  for (const { start, end } of spans) {
    if (start < at) continue
    if (start > at) pieces.push({ text: text.slice(at, start), marked: false })
    pieces.push({ text: text.slice(start, end), marked: true })
    at = end
  }
  if (at < text.length) pieces.push({ text: text.slice(at), marked: false })
  return pieces
}
