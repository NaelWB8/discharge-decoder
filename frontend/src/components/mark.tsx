import type { Entry } from "@/lib/entries"

const WORD = { passed: "Passed", blocked: "Blocked", skipped: "Skipped" }

type Props = {
  status: Entry["status"]
  /** False when the app can't point to a line in the note. Then nothing is joined. */
  joined: boolean
  lit: boolean
}

/**
 * What code found, drawn in the margin between the note and the plain version: a line that arrives, one that
 * stops at a red bar, or one with a red gap in it. The word is always there too, so the drawing is only decoration.
 */
export function Mark({ status, joined, lit }: Props) {
  const passed = status === "passed"
  return (
    <div
      className={`relative flex items-center gap-3 px-side split:block split:h-full split:px-2 split:pt-12 split:text-center ${
        // On small screens a problem says so before anything else. A pass comes after its sentence.
        passed ? "pb-5 max-split:order-last split:pb-4" : "pt-4 split:pb-4"
      }`}
    >
      {joined && (
        <svg
          aria-hidden
          viewBox="0 0 100 16"
          preserveAspectRatio="none"
          fill="none"
          className="h-4 w-10 shrink-0 split:absolute split:inset-x-0 split:top-8 split:w-full"
        >
          {status === "passed" && <Stroke d="M0 8H100" className={lit ? "stroke-foreground" : "stroke-join"} width={lit ? 3 : 2} />}
          {status === "blocked" && (
            <>
              <Stroke d="M0 8H98" className="stroke-foreground" width={3} />
              <Stroke d="M98 0V16" className="stroke-blocked split:hidden" width={6} />
            </>
          )}
          {status === "skipped" && (
            <>
              <Stroke d="M0 8H30M70 8H100" className="stroke-foreground" width={3} />
              <Stroke d="M30 0V16M70 0V16" className="stroke-blocked" width={4} />
            </>
          )}
        </svg>
      )}
      {status === "blocked" && <span aria-hidden className="absolute inset-y-0 right-0 w-3 bg-blocked max-split:hidden" />}
      <span className={passed ? "font-semibold text-soft" : "text-[1.375rem] leading-tight font-extrabold text-blocked split:pr-2"}>
        {WORD[status]}
      </span>
    </div>
  )
}

function Stroke({ d, className, width }: { d: string; className: string; width: number }) {
  return <path d={d} className={className} strokeWidth={width} vectorEffect="non-scaling-stroke" />
}
