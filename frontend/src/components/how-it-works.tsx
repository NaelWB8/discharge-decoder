import { useEffect, useState, type ReactNode } from "react"

import { Marked } from "@/components/marked"
import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { getExample, type Example } from "@/lib/api"
import { explainProblems } from "@/lib/evidence"

/**
 * Shape: one line followed through four cards, joined by arrows. The one that decides has a marigold edge.
 * The line, both sentences and the verdict come from how_it_works.py, which runs the real checker each time.
 * Nothing here is sent to the AI.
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
    <section id="how" className="glow px-side py-section [--at:4%_-8%_10%_38%] max-[72rem]:[--at:30%_-50%_20%_10%]">
      <h2 className="text-section text-balance">How it works</h2>
      <p className="mt-5 max-w-copy text-intro text-pretty text-soft">
        Follow one line from the note to the verdict. Python code makes the verdict, not the AI.
      </p>

      {example && (
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
          <ToggleGroup aria-label="Sentence to follow" value={[String(pick)]} onValueChange={([n]) => n && setPick(Number(n))}>
            {example.labels.map((label, n) => (
              <ToggleGroupItem key={label} value={String(n)}>{label}</ToggleGroupItem>
            ))}
          </ToggleGroup>
          <p className="max-w-[30rem] text-small text-pretty text-soft">Both sentences were prepared for this example. Nothing here is sent to Gemini.</p>
        </div>
      )}
      {error && (
        <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 card-blocked px-6 py-5">
          <p role="alert" className="font-bold text-blocked">{error}</p>
          <Button variant="plain" onClick={() => setTries(tries + 1)}>Try again</Button>
        </div>
      )}
      {example && !error && <Steps example={example} />}

      <div className="mt-10 card-outline px-6 py-6 split:px-8 split:py-7">
        <h3 className="card-title text-balance">What happens when a sentence is blocked?</h3>
        <ol className="mt-4 grid list-decimal grid-cols-1 gap-x-12 gap-y-4 pl-6 text-pretty marker:font-bold min-[72rem]:grid-cols-3">
          <li><b>Gemini tries once more.</b> The new sentence is used only if it passes the same check.</li>
          <li><b>If it still doesn't match, it stays blocked.</b> You see the note's own words and the reason.</li>
          <li><b>It goes on your "To ask about" list.</b> You can print the list and take it to your pharmacist or clinic.</li>
        </ol>
        <p className="mt-5 max-w-copy text-small text-pretty text-soft">
          The app doesn't correct the sentence itself, because a wrong guess about medicine could cause harm. Planted mistakes
          don't get a second try.
        </p>
      </div>
      <p className="mt-6 max-w-copy text-small text-pretty text-soft">
        "Passed" means the numbers and words matched. It doesn't mean the sentence is safe to follow.
      </p>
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
      <ol key={sentence} className="mt-8 grid grid-cols-1 min-[72rem]:grid-cols-4 min-[72rem]:gap-x-10">
        <Step label="The note" turn={0} className="card-outline">
          <p className="font-mono text-small leading-[1.6]">{line}</p>
        </Step>

        <Step label="Gemini rewrites it" turn={1} className="card-outline">
          {planted && <p className="text-small text-soft">Planted mistake, not written by the AI:</p>}
          <p className="text-pretty">
            {/* Red is too dark for this card, so the wrong words are bold as well as crossed out. */}
            {passed ? sentence : <s className="decoration-soft decoration-[1.5px]"><Marked text={sentence} find={inSentence} className="font-bold" /></s>}
          </p>
          <p className="mt-3 text-small text-soft">Gemini also points to the words in the note that its sentence came from.</p>
        </Step>

        <Step label="Python checks it" turn={2} className="card-outline border-2 border-action">
          <p className="font-bold">No AI in this step.</p>
          <p className="mt-2 text-small">Code compares the sentence with the note:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-small marker:text-soft">
            <li>numbers and units</li>
            <li>dates</li>
            <li>key words, such as "only if needed"</li>
            <li>the other words</li>
          </ul>
        </Step>

        <Step
          label="The verdict"
          className={passed ? "card" : "card-blocked rounded-panel"}
        >
          <p className={`text-[1.875rem] leading-[1.2] font-bold ${passed ? "" : "text-blocked"}`}>{passed ? "Passed" : "Blocked"}</p>
          {passed ? (
            <p className="mt-2">Code found nothing missing and nothing added.</p>
          ) : (
            <>
              <p className="mt-2 text-small">{reasons.join(" ")}</p>
              <p className="mt-3 text-small font-bold">The note's own words:</p>
              <p className="font-mono text-small leading-[1.6]"><Marked text={line} find={inNote} className="mark" /></p>
            </>
          )}
        </Step>
      </ol>
    </>
  )
}

/** A card, then an arrow to the next one: across in the gap on wide screens, down on small ones. */
function Step({ label, turn, className, children }: { label: string; turn?: number; className: string; children: ReactNode }) {
  const style = { "--turn": turn } as React.CSSProperties
  return (
    <li className="relative flex flex-col">
      <div className={`flex-1 px-6 py-6 ${className}`}>
        <h3 className="card-title mb-3">{label}</h3>
        {children}
      </div>
      {turn !== undefined && (
        <>
          <svg aria-hidden style={style} viewBox="0 0 28 16" fill="none" className="step-arrow absolute top-7 -right-[2.125rem] h-4 w-7 stroke-foreground max-[71.99rem]:hidden" strokeWidth={2}>
            <path d="M0 8H26M19.5 1.5L26 8L19.5 14.5" />
          </svg>
          <svg aria-hidden style={style} viewBox="0 0 16 36" fill="none" className="step-arrow-down my-2 ml-7 h-9 w-4 stroke-foreground min-[72rem]:hidden" strokeWidth={2}>
            <path d="M8 0V34M1.5 27.5L8 34.5L14.5 27.5" />
          </svg>
        </>
      )}
    </li>
  )
}
