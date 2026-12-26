import NumberFlow from "@number-flow/react"
import type { Ref } from "react"

import { Button } from "@/components/ui/button"
import type { Reading } from "@/lib/api"
import { SampleSteps } from "@/components/live-steps"
import { count, sayRenewed, summary, type Renewed } from "@/lib/entries"
import { say, sayHow, type Progress } from "@/lib/progress"

type Props = {
  /** The last answer. While loading it belongs to the previous request, so its counts are hidden. */
  last: Reading | null
  /** Set when the last answer came from "Ask the AI again". */
  renewed?: Renewed
  /** What app.py has reported so far for this request. */
  progress: Progress
  loading: boolean
  error: string
  hasNote: boolean
  onRetry: () => void
  ref?: Ref<HTMLDivElement>
}

/** What is happening: waiting, failed, or how many sentences passed. One strip above the note. */
export function Status({ last, renewed, progress, loading, error, hasNote, onRetry, ref }: Props) {
  const n = !error && last ? count(last) : null
  const waiting = loading && !error
  const how = sayHow(progress)
  const news = last && renewed ? sayRenewed(last.model, renewed) : ""

  return (
    <div
      ref={ref}
      tabIndex={-1}
      className={`scroll-mt-0 border-t-2 border-foreground px-side py-3 -outline-offset-4 ${error ? "bg-blocked-bg" : ""}`}
    >
      {/* Always mounted, so screen readers hear it change. They get the final counts, never rolling digits. */}
      <p role="status" className={waiting ? "py-2 text-lg font-bold" : "sr-only"}>
        {error ||
          (waiting
            ? say(progress)
            : last && `${summary(last)} ${news} ${how}`.trim())}
      </p>
      {waiting && <p className="-mt-1 pb-2 text-soft">This can take over a minute when Gemini is busy.</p>}

      {error && (
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3 py-2">
          <p aria-hidden className="text-lg font-bold text-destructive">{error}</p>
          <Button variant="plain" onClick={onRetry}>Try again</Button>
          {!hasNote && <p>Nothing could be loaded, so there is no note to show.</p>}
        </div>
      )}

      {n && (
        <div hidden={waiting}>
          <div className="flex flex-wrap items-center gap-x-10 gap-y-2">
            <div aria-hidden className="flex flex-wrap items-baseline gap-x-8 gap-y-1">
              <Count value={n.passed} label="passed the check" />
              <Count value={n.blocked} label="blocked" className={n.blocked ? "text-blocked" : ""} />
            </div>
            <div className="max-w-[72ch] min-[72rem]:flex-1">
              {news && <p aria-hidden className="font-semibold">{news}</p>}
              {how && <p aria-hidden>{how}</p>}
              {n.planted > 0 && (
                <p>
                  {n.planted === 1 ? "1 sentence is a planted mistake." : `${n.planted} sentences are planted mistakes.`} This
                  demo put {n.planted === 1 ? "it" : "them"} there. The AI didn't write {n.planted === 1 ? "it" : "them"}.
                </p>
              )}
              {n.skipped > 0 && (
                <p className="font-semibold">
                  The AI skipped {n.skipped} {n.skipped === 1 ? "line" : "lines"}. {n.skipped === 1 ? "It comes" : "They come"} first below, in the note's own words.
                </p>
              )}
              <p className="text-soft max-split:hidden">Code made the marks beside each line, not the AI.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/** Stands where the plain version will be: what is really happening, or where it stopped. */
export function Waiting({ progress, error }: { progress: Progress; error: string }) {
  return (
    <div className="placeholder">
      <p className="mb-3 max-w-[40ch] text-lg font-semibold">
        {error ? "There is no plain version to show. The original note is here, exactly as written." : "The plain version will appear here. You don't need to type anything."}
      </p>
      <SampleSteps progress={progress} failed={error} />
    </div>
  )
}

function Count({ value, label, className = "" }: { value: number; label: string; className?: string }) {
  return (
    <p className={`flex items-baseline gap-2 ${className}`}>
      <NumberFlow
        value={value}
        className="text-[2.5rem] leading-none font-extrabold"
        spinTiming={{ duration: 300, easing: "ease-out" }}
        transformTiming={{ duration: 300, easing: "ease-out" }}
        opacityTiming={{ duration: 150, easing: "ease-out" }}
      />
      <span className="text-lg font-bold">{label}</span>
    </p>
  )
}
