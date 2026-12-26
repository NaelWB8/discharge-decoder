import type { Entry } from "@/lib/entries"

const WORD = { passed: "Passed", blocked: "Blocked", skipped: "Skipped" }

type Props = {
  status: Entry["status"]
  /** False when the app can't point to a line in the note. Then nothing is joined. */
  joined: boolean
  lit: boolean
  /** The small-screen copy of a pass, directly under its sentence. The one in the margin is hidden there. */
  inline?: boolean
  /** Draw the line from the note when this appears, then bring down the red bar. Milliseconds. The word is there from the start. */
  draw?: { wait: number; land: number }
}

/**
 * What code found, drawn in the margin between the note and the plain version: a line that arrives, one that
 * stops at a red bar, or one with a red gap in it. The word is always there too, so the drawing is only decoration.
 */
export function Mark({ status, joined, lit, inline = false, draw }: Props) {
  const passed = status === "passed"
  return (
    <div
      style={draw && ({ "--wait": `${draw.wait}ms`, "--land": `${draw.land}ms` } as React.CSSProperties)}
      className={
        inline
          ? "mt-2 flex items-center gap-3 split:hidden"
          : // On small screens a problem says so before anything else.
            `relative px-side pt-4 max-split:items-center max-split:gap-3 split:h-full split:px-2 split:pt-12 split:pb-4 split:text-center ${passed ? "max-split:hidden" : "max-split:flex"}`
      }
    >
      {joined && (
        <svg
          aria-hidden
          viewBox="0 0 100 16"
          preserveAspectRatio="none"
          fill="none"
          className={`${draw ? "draw" : ""} h-4 w-10 shrink-0 split:absolute split:left-0 split:top-8 ${status === "blocked" ? "split:w-[calc(100%-1rem)]" : "split:w-full"}`}
        >
          {status === "passed" && (
            <>
              <Stroke d="M0 8H100" className="stroke-join" width={2} />
              <Stroke d="M0 8H100" className={`run ${lit ? "run-lit" : ""} stroke-foreground`} width={3} />
            </>
          )}
          {status === "blocked" && (
            <>
              <Stroke d="M0 8H99" className="stroke-foreground" width={3} />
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
      {status === "blocked" && <span aria-hidden className={`${draw ? "land" : ""} absolute inset-y-2 right-1 w-3 rounded-full bg-blocked max-split:hidden`} />}
      <span className={passed ? "font-semibold text-soft" : "text-[1.375rem] leading-tight font-extrabold text-blocked split:pr-2"}>
        {WORD[status]}
      </span>
    </div>
  )
}

function Stroke({ d, className, width }: { d: string; className: string; width: number }) {
  return <path d={d} className={className} strokeWidth={width} vectorEffect="non-scaling-stroke" />
}
