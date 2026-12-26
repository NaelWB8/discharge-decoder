import { useState, type ReactNode, type Ref } from "react"

import { Button } from "@/components/ui/button"

/** The same as in own_note.py. test_own_note.py compares it, and the example below. */
const LIMIT = 1500
const EXAMPLE = `DISCHARGE SUMMARY (MADE-UP)
Discharge date: 2026-12-27
Dx: hives.
Meds:
- STOP naproxen.
- Cetirizine 10 mg PO nocte x 7 days.
F/u GP in 2 weeks.
Return to ED if SOB or facial swelling.`

type Props = {
  text: string
  onWrite: (text: string) => void
  /** Why the note was turned away, or "". */
  refused: string
  box: Ref<HTMLTextAreaElement>
  button: ReactNode
}

/** The one place that takes typed text. It goes to app.py, which sends it to Gemini. It is never put in the address or saved. */
export function OwnNote({ text, onWrite, refused, box, button }: Props) {
  const [said, setSaid] = useState("")
  const over = text.length > LIMIT

  function write(next: string, saying = "") {
    onWrite(next)
    setSaid(saying)
  }

  return (
    <div className="grid grid-cols-1 gap-x-12 gap-y-6 split:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
      <div id="own-warning" className="bar-left max-w-[66ch] space-y-2 self-start text-lg text-pretty">
        <p><strong>Use a made-up note.</strong> Don't enter real patient details.</p>
        <p>The text is sent to <strong>Google Gemini</strong>, and people at Google may read it. This app doesn't save it.</p>
        <p>This is not medical advice.</p>
      </div>

      <div>
        <label htmlFor="own-note" className="block text-lg font-bold">Your made-up note</label>
        <textarea
          id="own-note"
          ref={box}
          rows={9}
          value={text}
          onChange={(e) => write(e.target.value)}
          // No maxLength: it would cut a pasted note short without saying so.
          aria-invalid={Boolean(refused) || over || undefined}
          aria-describedby={`own-warning own-hint${refused ? " own-refused" : ""}`}
          // Nothing may keep the text or send it off to be corrected.
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          className={`mt-2 block w-full resize-y rounded-box border-2 bg-note px-5 py-3 font-mono leading-[1.6] split:py-4 ${refused || over ? "border-blocked" : "border-foreground"}`}
        />
        <p id="own-hint" className="mt-1.5 flex flex-wrap justify-between gap-x-6 text-soft">
          <span>In English, one instruction on each line</span>
          <span className={`whitespace-nowrap ${over ? "font-bold text-blocked" : ""}`}>
            {text.length.toLocaleString("en-GB")} of {LIMIT.toLocaleString("en-GB")}
            <span className="sr-only"> characters used</span>
          </span>
        </p>
        {refused && <p id="own-refused" className="mt-2 text-lg font-bold text-blocked">{refused}</p>}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          {button}
          <Button variant="plain" onClick={() => write(EXAMPLE, "The box now holds a made-up example.")}>Fill in an example</Button>
          <Button
            variant="text"
            className="max-split:-ml-3"
            disabled={!text}
            focusableWhenDisabled
            onClick={() => {
              write("")
              document.getElementById("own-note")?.focus()
            }}
          >
            Clear
          </Button>
        </div>
        <p role="status" className="sr-only">{said}</p>
        {/* Always mounted, so screen readers hear it change. */}
        <div role="alert">{refused && <p className="sr-only">{refused}</p>}</div>
      </div>
    </div>
  )
}
