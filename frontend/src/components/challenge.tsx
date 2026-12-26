import { useEffect, useState } from "react"

import { CheckResult } from "@/components/check-result"
import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { getAttempt, type Attempt } from "@/lib/api"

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
    <section id="try" className="px-side py-section">
      <h2 className="text-section text-balance">Try to fool the <em className="key-phrase">checker</em></h2>
      <p className="mt-5 max-w-copy text-intro text-pretty text-soft">
        Change the sentence below. The same code that checks the AI will check yours. No AI is used here. An earlier
        version missed "for pain" where the note says fever. Now it blocks all 80 wrong sentences you can make.
      </p>

      {attempt && (
        <div className="mt-10 space-y-7 split:mt-12">
          {attempt.slots.map((slot, s) => (
            <div key={slot.title} className="grid grid-cols-1 gap-x-6 gap-y-3 split:grid-cols-[11rem_minmax(0,1fr)]">
              <h3 id={`slot-${s}`} className="font-bold split:pt-2.5">{slot.title}</h3>
              <ToggleGroup
                aria-labelledby={`slot-${s}`}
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
        <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 card-blocked px-6 py-5">
          <p role="alert" className="font-bold text-blocked">{error}</p>
          <Button variant="plain" onClick={() => setTries(tries + 1)}>Try again</Button>
        </div>
      )}

      {/* On small screens the choices are taller than the screen, so the answer stays in view at the bottom. */}
      {attempt && !error && <CheckResult {...attempt} label="Your test sentence, not advice:" sticky />}
    </section>
  )
}
