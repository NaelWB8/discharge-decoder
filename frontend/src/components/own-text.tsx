import { useRef, useState } from "react"

import { Arrow } from "@/components/arrow"
import { CheckResult } from "@/components/check-result"
import { Button } from "@/components/ui/button"
import { checkOwnText, Refused, type OwnCheck } from "@/lib/api"
import { useSlow } from "@/lib/use-slow"

type Box = "line" | "plain"
type Problem = { message: string; box: Box | null }

/** The same as in own_text.py. test_own_text.py compares them, and the two examples below. */
const LIMITS = { line: 200, plain: 300 }
const EXAMPLE = {
  line: "Metformin 500 mg PO BD with food.",
  matching: "Take metformin 500 mg by mouth twice a day with food.",
  wrong: "Take metformin 50 mg by mouth twice a day with food.",
}

/**
 * Shape: a note box and a plain box, side by side like the demo, with the result underneath. The text goes to the
 * checker in own_text.py and nowhere else. It is never put in the address, saved, or sent to the AI.
 */
export function OwnText() {
  const [text, setText] = useState({ line: "", plain: "" })
  const [result, setResult] = useState<OwnCheck | null>(null)
  const [problem, setProblem] = useState<Problem | null>(null)
  const [busy, setBusy] = useState(false)
  const [filled, setFilled] = useState("")
  const slow = useSlow(busy)
  const asked = useRef(0) // an answer for text that has since changed is ignored
  const boxes = { line: useRef<HTMLTextAreaElement>(null), plain: useRef<HTMLTextAreaElement>(null) }
  const answer = useRef<HTMLDivElement>(null)
  const empty = !text.line && !text.plain

  /** New text, so the old result no longer describes it. */
  function change(next: typeof text, said = "") {
    asked.current++
    setText(next)
    setResult(null)
    setProblem(null)
    setBusy(false)
    setFilled(said)
  }

  function refuse(message: string, box: Box | null) {
    setProblem({ message, box })
    if (box) boxes[box].current?.focus()
  }

  async function check() {
    if (busy) return
    const turn = ++asked.current
    setResult(null)
    setProblem(null)
    setFilled("")
    setBusy(true)
    try {
      const found = await checkOwnText(text.line, text.plain)
      if (turn !== asked.current) return
      setResult(found)
      requestAnimationFrame(() => answer.current?.scrollIntoView({ block: "nearest" }))
    } catch (e) {
      if (turn !== asked.current) return
      refuse((e as Error).message, e instanceof Refused ? e.box : null)
    }
    setBusy(false)
  }

  const box = (name: Box, label: string, hint: string, className: string) => {
    const over = text[name].length > LIMITS[name]
    const wrong = problem?.box === name
    return (
      <div className="flex flex-col">
        <label htmlFor={`own-${name}`} className="text-lg font-bold">{label}</label>
        <textarea
          id={`own-${name}`}
          ref={boxes[name]}
          rows={3}
          value={text[name]}
          onChange={(e) => change({ ...text, [name]: e.target.value })}
          // No maxLength: it would cut a pasted line short without saying so.
          aria-invalid={wrong || over || undefined}
          aria-describedby={`own-${name}-hint${wrong ? ` own-${name}-problem` : ""}`}
          // Nothing may keep the text or send it off to be corrected.
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          className={`mt-2 w-full flex-1 resize-y border-2 px-4 py-3 text-lg leading-[1.5] ${wrong || over ? "border-blocked" : "border-foreground"} ${className}`}
        />
        <p id={`own-${name}-hint`} className="mt-1.5 flex flex-wrap justify-between gap-x-4 text-soft">
          <span>{hint}</span>
          <span className={`whitespace-nowrap ${over ? "font-bold text-blocked" : ""}`}>
            {text[name].length} of {LIMITS[name]}
            <span className="sr-only"> characters used</span>
          </span>
        </p>
        {wrong && <p id={`own-${name}-problem`} className="mt-1 font-bold text-blocked">{problem.message}</p>}
      </div>
    )
  }

  return (
    <section id="own" className="scroll-mt-0 border-t-2 border-foreground py-14 split:py-20">
      <form
        noValidate
        aria-labelledby="own-title"
        className="px-side"
        onSubmit={(e) => {
          e.preventDefault()
          void check()
        }}
      >
        <h2 id="own-title" className="text-section font-bold text-balance">Try your own text</h2>
        <p className="mt-3 max-w-[62ch] text-lg text-pretty">
          Type one line from a discharge note and a plain version of it. The Python checker compares them. No AI is used.
        </p>
        <div className="mt-6 max-w-[66ch] border-l-4 border-foreground pl-4">
          <p className="font-bold">Use made-up text. Leave out names and personal details.</p>
          <p>This is a reading demo, not medical advice. Your text isn't saved or sent to Gemini.</p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 split:grid-cols-2 split:gap-8">
          {box("line", "One line from a note", "One instruction, no heading", "bg-note font-mono")}
          {box("plain", "Your plain-language version", "In English", "bg-paper")}
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={busy} focusableWhenDisabled className="max-split:w-full max-split:justify-between">
            {slow ? "Checking…" : "Check this sentence"}
            <Arrow />
          </Button>
          <Button variant="plain" onClick={() => change({ line: EXAMPLE.line, plain: EXAMPLE.matching }, "Both boxes now hold a matching example.")}>
            Fill in a matching example
          </Button>
          <Button variant="plain" onClick={() => change({ line: EXAMPLE.line, plain: EXAMPLE.wrong }, "Both boxes now hold a wrong example.")}>
            Fill in a wrong example
          </Button>
          <Button
            variant="text"
            className="max-split:-ml-3"
            disabled={empty}
            focusableWhenDisabled
            onClick={() => {
              change({ line: "", plain: "" })
              boxes.line.current?.focus()
            }}
          >
            Clear both boxes
          </Button>
        </div>
        <p role="status" className="sr-only">{slow ? "Checking" : filled}</p>
        {/* Always mounted, so screen readers hear it change. */}
        <div role="alert">
          {problem && (
            <p className={problem.box ? "sr-only" : "mt-6 bg-blocked-bg px-5 py-4 text-lg font-bold text-blocked"}>{problem.message}</p>
          )}
        </div>
      </form>

      <div ref={answer} className={`scroll-mb-6 ${result ? "max-split:mt-10" : ""}`}>
        {result && (
          <CheckResult
            {...result}
            label="Your sentence, not advice:"
            passedSaid="This doesn't mean the sentence is safe to follow."
            passedNote={
              <p className="mt-4 max-w-[58ch]">
                "Passed" means the words and numbers matched. It doesn't mean the sentence is safe to follow. The checker
                sees only the line you typed, and it can miss a change in meaning.
              </p>
            }
          />
        )}
      </div>
    </section>
  )
}
