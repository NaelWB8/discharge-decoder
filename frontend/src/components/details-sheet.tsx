import type { ReactNode } from "react"

import { Marked } from "@/components/marked"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { noSource, type Entry } from "@/lib/entries"
import { explainProblems } from "@/lib/evidence"
import { formatDay } from "@/lib/format"

const STATUS = {
  passed: { title: "Passed the check", text: "Code compared it with the note and found no difference in the things listed below." },
  blocked: { title: "Blocked", text: "This sentence doesn't match the note, so go by the note's own words." },
  skipped: { title: "Skipped by the AI", text: "The AI wrote nothing for this line, so there was nothing to check." },
}

const BLOCKED = "card-blocked rounded-panel"

type Props = { entry: Entry | null; model: string; open: boolean; onClose: () => void }

export function DetailsSheet({ entry, model, open, onClose }: Props) {
  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      {entry && (
        <SheetContent>
          <SheetTitle className="pr-28 text-section">{STATUS[entry.status].title}</SheetTitle>
          <SheetDescription className="mt-3 mb-6 text-pretty text-soft">{STATUS[entry.status].text}</SheetDescription>
          <Body entry={entry} model={model} />
        </SheetContent>
      )}
    </Sheet>
  )
}

function Body({ entry, model }: { entry: Entry; model: string }) {
  const { reasons, inNote, inSentence } = explainProblems(entry.problems)
  return (
    <>
      <Part title="The note says" look="card-note rounded-panel">
        {entry.source ? (
          <p className="font-mono text-small leading-[1.6]">
            <Marked text={entry.source} find={inNote} className="mark" />
          </p>
        ) : (
          <p>{noSource(entry)}</p>
        )}
      </Part>

      {entry.plain && (
        <Part
          title={entry.planted ? "Planted mistake, not written by the AI" : `Written by ${model}`}
          look={entry.status === "blocked" ? BLOCKED : undefined}
        >
          {entry.status === "blocked" ? (
            <p>
              <s className="decoration-blocked">
                <Marked text={entry.plain} find={inSentence} className="font-bold text-blocked" />
              </s>
            </p>
          ) : (
            <p className="sentence">{entry.plain}</p>
          )}
        </Part>
      )}

      {entry.status === "blocked" && (
        <Part title="Why it was blocked" look={BLOCKED}>
          <ul className="space-y-1">
            {reasons.map((r) => <li key={r}>{r}</li>)}
          </ul>
          <p className="mt-3 text-small text-soft">
            The app only reports what failed. It doesn't say whether the other checks passed.
          </p>
        </Part>
      )}

      {/* The API puts a sentence under "accepted" only when checker.py found no problem with any of these. */}
      {entry.status === "passed" && (
        <Part title="What matched">
          <ul className="list-disc space-y-1 pl-5">
            <li>The quote is in the note</li>
            <li>Numbers and units</li>
            <li>Key words, such as "stop" and "only if needed"</li>
            <li>The other words, apart from small ones such as "the" and "your"</li>
            {entry.kind === "medicines" && <li>The medicine's name, and whether to take or stop it</li>}
          </ul>
          <p className="mt-3 text-small text-soft">The same words in a different order can still get through. Read the note's line too.</p>
        </Part>
      )}

      {entry.date && (
        <Part title="Date worked out by code">
          <p><span className="mark ml-0 tabular-nums">{formatDay(entry.date)}</span></p>
          <p className="mt-1.5 text-small text-soft">Counted from the discharge date. Confirm the day with your clinic.</p>
        </Part>
      )}

      {entry.status !== "passed" && (
        <Part title="What to do">
          <p>Ask your pharmacist or doctor what the {entry.source ? "note's line" : "original note"} means.</p>
        </Part>
      )}
    </>
  )
}

/** The panel is drawn outside the page, so each card brings its own colours and fonts: mint for the note, pink for what was blocked. */
function Part({ title, look = "card", children }: { title: string; look?: string; children: ReactNode }) {
  return (
    <section className={`mt-3 px-5 py-4 text-pretty split:px-6 split:py-5 ${look}`}>
      <h3 className="mb-1 text-small font-bold">{title}</h3>
      {children}
    </section>
  )
}
