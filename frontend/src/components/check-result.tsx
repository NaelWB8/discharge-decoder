import type { ReactNode } from "react"

import { Mark } from "@/components/mark"
import { Marked } from "@/components/marked"
import { explainProblems } from "@/lib/evidence"

type Props = {
  line: string
  sentence: string
  /** What the checker said. None means it passed. */
  problems: string[]
  /** How the sentence differs from the note, when that is known without the checker. */
  differences?: string[]
  /** Goes before the sentence, so it can't be read as advice. */
  label: string
  /** Shown under a sentence that passed. */
  passedNote?: ReactNode
  /** The short version of it, for screen readers. */
  passedSaid?: string
  /** Keep the word at the bottom of a small screen while the choices above it are used. */
  sticky?: boolean
}

/** One test sentence after the real check, in the same note, margin and plain columns as the demo. */
export function CheckResult({ line, sentence, problems, differences = [], label, passedNote, passedSaid = "", sticky = false }: Props) {
  const passed = problems.length === 0
  const fooled = passed && differences.length > 0
  const { reasons, inNote, inSentence } = explainProblems(problems)
  const verdict = fooled ? "Passed, but it's wrong" : passed ? "Passed" : "Blocked"
  const bad = fooled || !passed

  return (
    <>
      <p role="status" className="sr-only">{`${verdict}. ${fooled ? differences.join(" ") : passed ? passedSaid : reasons.join(" ")}`}</p>
      <p
        aria-hidden
        className={`${sticky ? "sticky bottom-2 z-10" : ""} mx-2 mt-4 mb-2 rounded-full border-2 border-foreground px-5 py-3 text-[1.375rem] leading-tight font-extrabold split:hidden ${bad ? "bg-blocked-bg text-blocked" : "bg-paper"}`}
      >
        {verdict}
      </p>
      <div className="copy split:mt-10">
        <div className="panel rounded-panel bg-note py-4 split:my-2 split:mr-0 split:py-6 split:pr-8">
          <p className="text-soft">The note says</p>
          <p className="mt-1 font-mono leading-[1.6]"><Marked text={line} find={inNote} className="mark" /></p>
        </div>
        <div className="max-split:hidden"><Mark key={sentence} status={passed ? "passed" : "blocked"} joined lit={false} draw={{ wait: 0, land: 450 }} /></div>
        <div className={`panel rounded-panel py-5 max-split:mt-2 split:my-2 split:ml-0 split:min-h-60 split:pl-8 ${bad ? "bg-blocked-bg" : ""}`}>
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
          <p className={`${bad ? "mt-4" : ""} text-soft`}>{label}</p>
          {bad ? (
            <p className="mt-1 max-w-[58ch]">
              <s className="decoration-blocked"><Marked text={sentence} find={inSentence} className="font-bold text-blocked" /></s>
            </p>
          ) : (
            <p className="mt-1 max-w-[44ch] text-plain font-medium text-pretty">{sentence}</p>
          )}
          {passed && !fooled && passedNote}
        </div>
      </div>
    </>
  )
}
