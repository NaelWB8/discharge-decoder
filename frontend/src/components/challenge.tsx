import { useEffect, useState } from "react"

import { Mark } from "@/components/mark"
import { Marked } from "@/components/marked"
import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { getAttempt, type Attempt } from "@/lib/api"
import { explainProblems } from "@/lib/evidence"

/**
 * Shape: a form. Each part of the sentence on the left, its set choices on the right, and the result underneath.
 * There is no text box on purpose: challenge.py takes choice numbers and nothing else.
 */
export function Challenge() {
  const [pick, setPick] = useState([0, 0, 0, 0])
  const [tries, setTries] = useState(0)
  const [attempt, setAttempt] = useState<Attempt | null>(null)
  const [error, setError] = useState("")

  useEffect(() => {
    let current = true // an answer for choices that have since changed is ignored
    getAttempt(pick).then(
      (a) => {
        if (!current) return
        setAttempt(a)
        setError("")
      },
      (e: Error) => current && setError(e.message)
    )
    return () => {
      current = false
    }
  }, [pick, tries])

  return (
    <section id="try" className="scroll-mt-0 border-t-2 border-foreground py-14 split:py-20">
      <div className="px-side">
        <h2 className="text-section font-bold text-balance">Try to fool the checker</h2>
        <p className="mt-3 max-w-[62ch] text-lg text-pretty">
          Change the sentence below. The same code that checks the AI will check yours. No AI is used here. An earlier
          version missed "for pain" where the note says fever. Now it blocks all 80 wrong sentences you can make.
        </p>

        {attempt && (
          <div className="mt-10 border-t split:mt-12">
            {attempt.slots.map((slot, s) => (
              <div key={slot.title} className="grid grid-cols-1 gap-y-3 border-b py-5 split:grid-cols-[var(--inner)]">
                <h3 id={`slot-${s}`} className="text-lg font-bold split:pt-2.5">{slot.title}</h3>
                <ToggleGroup
                  aria-labelledby={`slot-${s}`}
                  className="split:col-span-2 split:col-start-2 split:pl-8"
                  value={[String(pick[s])]}
                  onValueChange={([n]) => n && setPick(pick.map((old, i) => (i === s ? Number(n) : old)))}
                >
                  {slot.options.map((words, n) => (
                    <ToggleGroupItem key={n} value={String(n)} className="max-split:scroll-mb-20">{words || "leave it out"}</ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </div>
            ))}
          </div>
        )}
        {error && (
          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 bg-blocked-bg px-5 py-4">
            <p role="alert" className="text-lg font-bold text-blocked">{error}</p>
            <Button variant="plain" onClick={() => setTries(tries + 1)}>Try again</Button>
          </div>
        )}
      </div>

      {attempt && !error && <Result attempt={attempt} />}
    </section>
  )
}

function Result({ attempt: { line, sentence, problems, differences } }: { attempt: Attempt }) {
  const passed = problems.length === 0
  const fooled = passed && differences.length > 0
  const { reasons, inNote, inSentence } = explainProblems(problems)
  const verdict = fooled ? "Passed, but it's wrong" : passed ? "Passed" : "Blocked"
  const bad = fooled || !passed

  return (
    <>
      <p role="status" className="sr-only">{`${verdict}. ${fooled ? differences.join(" ") : reasons.join(" ")}`}</p>
      {/* On small screens the choices are taller than the screen, so the answer stays in view at the bottom. */}
      <p
        aria-hidden
        className={`sticky bottom-0 z-10 border-y-2 border-foreground px-side py-3 text-[1.375rem] leading-tight font-extrabold split:hidden ${bad ? "bg-blocked-bg text-blocked" : "bg-paper"}`}
      >
        {verdict}
      </p>
      <div className="copy split:mt-10">
        <div className="bg-note px-side py-4 split:py-6 split:pr-8">
          <p className="text-soft">The note says</p>
          <p className="mt-1 font-mono leading-[1.6]"><Marked text={line} find={inNote} className="mark" /></p>
        </div>
        <div className="max-split:hidden"><Mark key={sentence} status={passed ? "passed" : "blocked"} joined lit={false} draw /></div>
        <div className={`px-side py-5 split:min-h-60 split:pl-8 ${bad ? "bg-blocked-bg" : ""}`}>
          {fooled && (
            <>
              <p className="text-plain font-bold text-blocked max-split:hidden">You fooled the checker</p>
              <p className="text-lg font-bold text-blocked split:hidden">You fooled the checker.</p>
              <p className="mt-2 max-w-[58ch] text-lg">
                {differences.join(" ")} The checker missed it. That's why the note's own line
                always stays beside the plain one.
              </p>
            </>
          )}
          {!passed && <p className="max-w-[58ch] text-lg font-semibold">{reasons.join(" ")}</p>}
          <p className={`${bad ? "mt-4" : ""} text-soft`}>Your test sentence, not advice:</p>
          {bad ? (
            <p className="mt-1 max-w-[58ch]">
              <s className="decoration-blocked"><Marked text={sentence} find={inSentence} className="font-bold text-blocked" /></s>
            </p>
          ) : (
            <p className="mt-1 max-w-[44ch] text-plain font-medium text-pretty">{sentence}</p>
          )}
        </div>
      </div>
    </>
  )
}
