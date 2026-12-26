import { useEffect, useState, type ReactNode } from "react"

import { Marked } from "@/components/marked"
import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { getExample, type Example } from "@/lib/api"
import { explainProblems } from "@/lib/evidence"

/**
 * Shape: one line followed through four steps, joined by arrows. The line, both sentences and the verdict come from
 * how_it_works.py, which runs the real checker each time. Nothing here is sent to the AI.
 */
export function HowItWorks() {
  const [pick, setPick] = useState(0)
  const [tries, setTries] = useState(0)
  const [example, setExample] = useState<Example | null>(null)
  const [error, setError] = useState("")

  useEffect(() => {
    let current = true // an answer for the sentence that was left behind is ignored
    getExample(pick).then(
      (e) => {
        if (!current) return
        setExample(e)
        setError("")
      },
      (e: Error) => current && setError(e.message)
    )
    return () => {
      current = false
    }
  }, [pick, tries])

  return (
    <section id="how" className="scroll-mt-0 border-t-2 border-foreground px-side py-14 split:py-20">
      <h2 className="text-section font-bold text-balance">How it works</h2>
      <p className="mt-3 max-w-[62ch] text-lg text-pretty">
        Follow one line from the note to the verdict. Python code makes the verdict, not the AI.
      </p>

      {example && (
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <ToggleGroup aria-label="Sentence to follow" value={[String(pick)]} onValueChange={([n]) => n && setPick(Number(n))}>
            {example.labels.map((label, n) => (
              <ToggleGroupItem key={label} value={String(n)}>{label}</ToggleGroupItem>
            ))}
          </ToggleGroup>
          <p className="text-soft">Both sentences were prepared for this example. Nothing here is sent to Gemini.</p>
        </div>
      )}
      {error && (
        <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 bg-blocked-bg px-5 py-4">
          <p role="alert" className="text-lg font-bold text-blocked">{error}</p>
          <Button variant="plain" onClick={() => setTries(tries + 1)}>Try again</Button>
        </div>
      )}
      {example && !error && <Steps example={example} />}

      <div className="mt-8 max-w-[80ch] space-y-2">
        <p className="font-semibold">
          If a sentence is blocked, Gemini gets one second try. It is used only if it passes the same check.
        </p>
        <p>"Passed" means the numbers and words matched. It doesn't mean the sentence is safe to follow.</p>
      </div>
    </section>
  )
}

function Steps({ example: { line, sentence, planted, problems } }: { example: Example }) {
  const passed = problems.length === 0
  const { reasons, inNote, inSentence } = explainProblems(problems)

  return (
    <>
      <p role="status" className="sr-only">
        {passed ? "Passed. This doesn't mean the sentence is safe to follow." : `Blocked. ${reasons.join(" ")}`}
      </p>
      {/* The key draws the arrows again for each sentence. The words are there from the start. */}
      <ol key={sentence} className="mt-8 grid grid-cols-1 min-[72rem]:grid-cols-4">
        <Step label="The note" turn={0} className="bg-note">
          <p className="font-mono leading-[1.6]">{line}</p>
        </Step>

        <Step label="Gemini rewrites it" turn={1} className="border-2 border-foreground min-[72rem]:border-r-0 min-[72rem]:border-l-0">
          {planted && <p className="text-soft">Planted mistake, not written by the AI:</p>}
          <p className="text-lg font-medium text-pretty">
            {passed ? sentence : (
              <s className="decoration-blocked"><Marked text={sentence} find={inSentence} className="font-bold text-blocked" /></s>
            )}
          </p>
          <p className="mt-3">Gemini also points to the words in the note that its sentence came from.</p>
        </Step>

        <Step label="Python checks it" turn={2} className="bg-foreground text-paper">
          <p className="text-lg font-bold">No AI in this step.</p>
          <p className="mt-2">Code compares the sentence with the note:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>numbers and units</li>
            <li>dates</li>
            <li>key words, such as "only if needed"</li>
            <li>the other words</li>
          </ul>
        </Step>

        <Step
          label="The verdict"
          className={passed ? "border-2 border-foreground" : "border-2 border-blocked bg-blocked-bg"}
        >
          <p className={`text-plain font-extrabold ${passed ? "" : "text-blocked"}`}>{passed ? "Passed" : "Blocked"}</p>
          {passed ? (
            <p className="mt-2">Code found nothing missing and nothing added.</p>
          ) : (
            <>
              <p className="mt-2">{reasons.join(" ")}</p>
              <p className="mt-3 font-bold">The note's own words:</p>
              <p className="font-mono leading-[1.6]"><Marked text={line} find={inNote} className="mark" /></p>
            </>
          )}
        </Step>
      </ol>
    </>
  )
}

/** A short label, then an arrow to the next step: across on wide screens, down on small ones. */
function Step({ label, turn, className, children }: { label: string; turn?: number; className: string; children: ReactNode }) {
  const style = { "--turn": turn } as React.CSSProperties
  return (
    <li className="flex flex-col">
      <div className="flex min-h-10 items-center gap-3">
        <h3 className="text-lg font-bold min-[72rem]:whitespace-nowrap">{label}</h3>
        {turn !== undefined && (
          <span aria-hidden style={style} className="step-arrow mr-3 flex min-w-6 flex-1 items-center max-[71.99rem]:hidden">
            <span className="h-0.5 flex-1 bg-foreground" />
            <svg viewBox="0 0 10 16" fill="none" className="-ml-2.5 h-4 w-2.5 stroke-foreground" strokeWidth={2}>
              <path d="M1.5 1.5L8.5 8L1.5 14.5" />
            </svg>
          </span>
        )}
      </div>
      <div className={`flex-1 px-5 py-5 ${className}`}>{children}</div>
      {turn !== undefined && (
        <svg aria-hidden style={style} viewBox="0 0 16 36" fill="none" className="step-arrow-down mt-2 ml-5 h-9 w-4 stroke-foreground min-[72rem]:hidden" strokeWidth={2}>
          <path d="M8 0V34M1.5 27.5L8 34.5L14.5 27.5" />
        </svg>
      )}
    </li>
  )
}
