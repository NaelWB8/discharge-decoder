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
  /** Keep the word at the bottom of a small screen while the choices above it are used. */
  sticky?: boolean
}

/** One test sentence after the real check, on the same card as a line of the demo. */
export function CheckResult({ line, sentence, problems, differences = [], label, sticky = false }: Props) {
  const passed = problems.length === 0
  const fooled = passed && differences.length > 0
  const { reasons, inNote, inSentence } = explainProblems(problems)
  const verdict = fooled ? "Passed, but it's wrong" : passed ? "Passed" : "Blocked"
  const bad = fooled || !passed

  return (
    <>
      <p role="status" className="sr-only">{`${verdict}. ${fooled ? differences.join(" ") : reasons.join(" ")}`}</p>
      <p
        aria-hidden
        className={`${sticky ? "sticky bottom-2 z-10" : ""} mt-8 mb-3 rounded-full px-6 py-3 text-[1.375rem] leading-tight font-bold split:hidden ${bad ? "card-blocked text-blocked" : "card"}`}
      >
        {verdict}
      </p>
      <div className="card line-grid px-4 py-5 split:mt-12 split:px-8 split:py-9">
        <div className="card-note px-5 py-4">
          <p className="text-small text-soft">The note says</p>
          <p className="mt-0.5 font-mono text-small leading-[1.6]"><Marked text={line} find={inNote} className="mark" /></p>
        </div>
        <Mark status={passed ? "passed" : "blocked"} className="max-split:hidden split:self-center split:text-center" />
        <div className={`flex flex-col justify-center split:min-h-56 ${bad ? "card-blocked px-5 py-4 max-split:mt-3 split:px-6 split:py-5" : "max-split:mt-4 max-split:px-1 split:py-3 split:pl-2"}`}>
          {fooled && (
            <>
              <p className="card-title text-blocked max-split:hidden">You fooled the checker</p>
              <p className="font-bold text-blocked split:hidden">You fooled the checker.</p>
              <p className="mt-2 max-w-[36rem]">
                {differences.join(" ")} The checker missed it. That's why the note's own line
                always stays beside the plain one.
              </p>
            </>
          )}
          {!passed && <p className="max-w-[36rem] font-semibold">{reasons.join(" ")}</p>}
          <p className={`${bad ? "mt-3" : ""} text-small text-soft`}>{label}</p>
          {bad ? (
            <p className="max-w-[36rem]">
              <s className="decoration-blocked"><Marked text={sentence} find={inSentence} className="font-bold text-blocked" /></s>
            </p>
          ) : (
            <p className="sentence mt-0.5 max-w-[38rem]">{sentence}</p>
          )}
        </div>
      </div>
    </>
  )
}
