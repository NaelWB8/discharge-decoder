import { useRef } from "react"

import { Beam } from "@/components/ui/beam"
import { OPENING } from "@/lib/examples"

/** One phrase from the sample note, joined to its plain version. The page's only decorative motion. */
export function Opening() {
  const box = useRef<HTMLParagraphElement>(null)
  const note = useRef<HTMLSpanElement>(null)
  const plain = useRef<HTMLSpanElement>(null)

  return (
    <p
      ref={box}
      className="relative mt-4 flex flex-col items-start gap-5 text-base split:mt-6 split:flex-row split:items-center split:gap-24 split:text-lg"
    >
      <span ref={note} className="bg-note px-3 py-1.5 font-mono">{OPENING.note}</span>
      <span className="sr-only"> means </span>
      <span ref={plain} className="font-[650]">{OPENING.plain}</span>
      <Beam containerRef={box} fromRef={note} toRef={plain} />
    </p>
  )
}
