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
  morning: "morning",
  night: "night|bedtime",
  above: "above|over|higher than|more than",
  below: "below|under|lower than|less than",
  daily: "(?:once )?daily|(?:[a-z]+ times? )?(?:a|per) day|every day|bid|tid|qid",
}

/** How each unit in checker.py's UNITS can be written after a number. */
const UNITS: Record<string, string> = {
  pill: "(?:pill|tablet)s?",
  celsius: "(?:°\\s*c?|c|degrees?(?: celsius| c)?)",
  hour: "hours?",
  day: "days?",
  week: "weeks?",
  month: "months?",
  time: "times?",
  dose: "doses?",
}

const SPECIAL: Record<string, string> = {
  "2 time": "bid|twice",
  "3 time": "tid",
  "4 time": "qid",
}

const WORDS = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"]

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

function sayQuantity(quantity: string) {
  const [number, unit = ""] = quantity.split(" ")
  if (unit === "celsius") return `${number} C`
  const plural = number !== "1" && unit in UNITS
  return `${number} ${unit}${plural ? "s" : ""}`.trim()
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
    const word = problem.match(/^(Left out|Added) '(.+)'\.$/)
    if (numbers) {
      const left = numbers[1] === "left out"
      for (const q of numbers[2].split(", ").sort(byNumber)) {
        ;(left ? missing : added).push(sayQuantity(q))
        ;(left ? inNote : inSentence).push(quantityPattern(q))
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
  [whole("bid"), whole("(?:2|two) times (?:a day|daily)|twice (?:a day|daily)")],
  [whole("tid"), whole("(?:3|three) times (?:a day|daily)")],
  [whole("qid"), whole("(?:4|four) times (?:a day|daily)")],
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
