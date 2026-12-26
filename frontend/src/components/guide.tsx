import { useEffect, useRef } from "react"

import { Button } from "@/components/ui/button"

/** "target" is the data-guide of the part that gets a ring. The rings are in index.css. */
export const CARDS = [
  { step: 0, target: "notes", title: "Pick a note", text: "These three notes are invented. Choose one, or type a made-up note of your own." },
  { step: 0, target: "decode", title: "Press \"Decode this note\"", text: "Gemini rewrites the note, then Python code checks every line. It can take over a minute when Gemini is busy." },
  { step: 1, target: "steps", title: "Watch each step", text: "A step lights up only when it really happens. When all five are done, open the result." },
  { step: 2, target: "problem", title: "Red means blocked", text: "Code found that this sentence didn't match, so you see the note's own words. Press Details for the reason." },
  { step: 3, target: "ask", title: "Take it with you", text: "This list shows what to ask your pharmacist or clinic. You can print it." },
]

type Props = {
  card: number
  step: number
  reached: number
  /** How many lines were blocked or skipped. */
  problems: number
  onTurn: (card: number) => void
  onClose: () => void
}

/**
 * The pop-up guide. It sits in a corner, or along the bottom on phones, and puts a ring around what it describes, so it never
 * covers it. It isn't a modal: the page stays usable. Cards change only when a button is pressed or another step is opened.
 */
export function Guide({ card, step, reached, problems, onTurn, onClose }: Props) {
  const popup = useRef<HTMLElement>(null)
  const { title, text, target, step: about } = CARDS[card]
  const last = card === CARDS.length - 1

  // Only on opening. After that the focus stays on the button, and the new words are read out.
  useEffect(() => popup.current?.focus({ preventScroll: true }), [])

  useEffect(() => {
    // After LiveDemo has gone to the top of a new step.
    const frame = requestAnimationFrame(() => about === step && uncover(target, popup.current!))
    return () => cancelAnimationFrame(frame)
  }, [target, about, step])

  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector("[data-slot=sheet-content]")) onClose()
    }
    addEventListener("keydown", escape)
    return () => removeEventListener("keydown", escape)
  }, [onClose])

  const later = about <= reached
    ? about === 2 && problems === 0 && "Nothing was blocked or skipped this time."
    : about === 1 ? "You'll see this after you press \"Decode this note\"." : "You'll see this once a note is decoded."

  return (
    <section
      ref={popup}
      tabIndex={-1}
      role="dialog"
      aria-label="Guide"
      className={`fixed inset-x-0 bottom-0 z-30 max-h-[60svh] overflow-y-auto rounded-t-panel bg-foreground px-5 pt-4 pb-5 text-paper outline-none [--ring:var(--paper)] print:hidden split:bottom-6 split:w-[29rem] split:rounded-panel split:px-7 split:pt-5 split:pb-6 ${target === "problem" ? "split:right-auto split:left-6" : "split:right-6 split:left-auto"}`}
    >
      <div aria-live="polite">
        <p className="text-note">Guide, {card + 1} of {CARDS.length}</p>
        <h2 className="mt-0.5 text-2xl leading-[1.3] font-bold">{title}</h2>
        <p className="mt-1.5 text-pretty">{text}</p>
        {later && <p className="mt-1.5 font-semibold text-pretty">{later}</p>}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button onClick={() => (last ? onClose() : onTurn(card + 1))}>{last ? "Finish" : "Next"}</Button>
        {card > 0 && (
          <Button
            variant="plain"
            className="border-paper"
            onClick={() => {
              if (card === 1) popup.current?.focus() // this button is about to go
              onTurn(card - 1)
            }}
          >
            Back
          </Button>
        )}
        {!last && <Button variant="text" className="ml-auto text-paper" onClick={onClose}>Skip guide</Button>}
      </div>
    </section>
  )
}

/** Scrolls just far enough that the ringed part isn't behind the guide or the bar at the top. */
function uncover(target: string, popup: HTMLElement) {
  const part = document.querySelector(`[data-guide="${target}"]`)
  // On phones the steps stay where they are, because what is happening now and the button to the result are above them.
  if (!part || (target === "steps" && !matchMedia("(min-width: 56.25rem)").matches)) return
  const [a, b] = [part.getBoundingClientRect(), popup.getBoundingClientRect()]
  const top = 76 // the bar, and room for the ring
  const bottom = (a.right > b.left && a.left < b.right ? b.top : innerHeight) - 16
  const by = a.bottom > bottom ? Math.min(a.bottom - bottom, a.top - top) : Math.min(0, a.top - top)
  if (by) scrollBy({ top: by })
}
