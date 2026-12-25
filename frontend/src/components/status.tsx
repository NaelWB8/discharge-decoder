import NumberFlow from "@number-flow/react"
import type { Ref } from "react"

import { Button } from "@/components/ui/button"
import type { Reading } from "@/lib/api"
import { count, summary } from "@/lib/entries"

type Props = {
  /** The last answer. While loading it belongs to the previous request, so its counts are hidden. */
  last: Reading | null
  loading: boolean
  error: string
  hasNote: boolean
  onRetry: () => void
  ref?: Ref<HTMLDivElement>
}

const HINT = "max-w-[58ch] text-soft"
const SECTIONS = ["Now", "Follow-up", "Get help if"]

/** What is happening: waiting, failed, or how many sentences passed. */
export function Status({ last, loading, error, hasNote, onRetry, ref }: Props) {
  const n = !error && last ? count(last) : null
  const waiting = loading && !error

  return (
    <div ref={ref} tabIndex={-1} aria-busy={waiting} className="scroll-mt-8 outline-offset-8">
      {/* Always mounted, so screen readers hear it change. They get the final counts, never rolling digits. */}
      <p role="status" className={waiting ? "text-lg font-[630]" : "sr-only"}>
        {error ||
          (waiting
            ? "Reading the note. This can take up to a minute when the AI is busy."
            : last && summary(last))}
      </p>

      {error && (
        <div className="-mx-4 bg-blocked-bg px-4 py-4">
          <p aria-hidden className="text-lg font-[650] text-destructive">{error}</p>
          <p className="mt-1 max-w-[58ch]">
            {hasNote
              ? "There is no plain version to show. The original note is here, exactly as written."
              : "Nothing could be loaded, so there is no note to show."}
          </p>
          <Button className="mt-4" onClick={onRetry}>Try again</Button>
        </div>
      )}

      {n && (
        <div hidden={waiting}>
          <div aria-hidden className="flex flex-wrap items-baseline gap-x-8 gap-y-1">
            <Count value={n.passed} label="passed the check" />
            <Count value={n.blocked} label="blocked" className={n.blocked ? "text-blocked" : ""} />
          </div>
          {n.planted > 0 && (
            <p className="mt-2 max-w-[58ch]">
              {n.planted === 1 ? "1 sentence is a planted mistake." : `${n.planted} sentences are planted mistakes.`} This
              demo put {n.planted === 1 ? "it" : "them"} there. The AI didn't write {n.planted === 1 ? "it" : "them"}.
            </p>
          )}
          {n.skipped > 0 && (
            <p className="mt-2 max-w-[58ch] font-[550]">
              The AI skipped {n.skipped} {n.skipped === 1 ? "line" : "lines"}. {n.skipped === 1 ? "It comes" : "They come"} first below, in the note's own words.
            </p>
          )}
          <p className={`mt-2 split:hidden ${HINT}`}>Each line of the note has its plain version below it.</p>
          <p className={`mt-2 max-split:hidden ${HINT}`}>
            The AI explains medicines, follow-ups and warning signs. The other lines stay as written.
          </p>
        </div>
      )}

      {waiting && (
        <>
          <p className={`mt-1 ${HINT}`}>
            {hasNote ? "Until then, the note is shown as written." : "The note is loading too."} The empty bars are
            placeholders. They don't show how many sentences there will be.
          </p>
          <ul aria-hidden className="placeholder mt-5 space-y-4">
            {SECTIONS.map((s) => (
              <li key={s}>
                <span className="font-[650] text-soft">{s}</span>
                <span className="mt-1.5 block h-8 max-w-[26rem] bg-background" />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

function Count({ value, label, className = "" }: { value: number; label: string; className?: string }) {
  return (
    <p className={`flex items-baseline gap-2 ${className}`}>
      <NumberFlow
        value={value}
        className="text-section font-[680]"
        spinTiming={{ duration: 300, easing: "ease-out" }}
        transformTiming={{ duration: 300, easing: "ease-out" }}
        opacityTiming={{ duration: 150, easing: "ease-out" }}
      />
      <span className="text-lg font-[630]">{label}</span>
    </p>
  )
}
