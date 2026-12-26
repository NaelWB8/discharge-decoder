import { Arrow } from "@/components/arrow"
import { Columns } from "@/components/sweep"
import { buttonVariants } from "@/components/ui/button"
import { explainProblems } from "@/lib/evidence"
import { DECODED, PLANTED } from "@/lib/examples"

const LIMIT = PLANTED[1]

/** The title page. It stays where it is while the demo slides up over it. */
export function Intro() {
  return (
    <header className="intro flex min-h-svh flex-col">
      <aside aria-label="Notice" className="bg-foreground px-side py-3 text-paper">
        Reading demo with invented notes. Not medical advice. Ask your doctor or pharmacist about your own care.
      </aside>
      <div className="relative flex flex-1 flex-col justify-between gap-12 bg-note px-side pt-6 pb-5 split:pt-9">
        <div className="grid grid-cols-1 gap-x-12 min-[72rem]:grid-cols-2">
          <div>
            <p className="max-w-[17ch] text-section text-balance">Hospital discharge notes in plain language</p>
            <p className="mt-4 max-w-[46ch] text-lg text-pretty">
              When you leave hospital, you may get a note about your medicines, your next visit and when to get help. It can
              be hard to read. This demo turns three invented notes into everyday words and checks every sentence.
            </p>
            <a
              href="/demo?guide=1"
              className={buttonVariants({ className: "mt-5" })}
              // Tabbing back here when the demo is on top would leave the focus hidden underneath it.
              onFocus={() => scrollY > 0 && scrollTo({ top: 0, behavior: "instant" })}
            >
              Start the live demo
              <Arrow />
            </a>
          </div>
          <Proof />
        </div>
        <h1 className="-ml-[0.06em] text-title whitespace-nowrap">Discharge <br /><span className="block split:text-right">Decoder</span></h1>
        <Columns className="title-column" />
      </div>
    </header>
  )
}

/** One decoded line and one blocked one. Fixed words, never from the AI. Smaller screens go straight to the demo instead. */
function Proof() {
  return (
    <figure className="w-full max-w-[40rem] self-start justify-self-end rounded-panel bg-paper p-2 max-[72rem]:hidden">
      <div className="pt-2 pr-4 pb-3 pl-9">
        <p className="font-mono text-soft">{DECODED.note}</p>
        <p className="mt-1 text-[1.375rem] leading-[1.3] font-medium text-pretty">{DECODED.plain}</p>
      </div>
      <div className="relative rounded-box bg-blocked-bg py-3 pr-4 pl-9">
        <span aria-hidden className="absolute inset-y-3 left-3 w-2.5 rounded-full bg-blocked" />
        <p className="font-mono leading-[1.4]">{LIMIT.note}</p>
        <p className="mt-1 leading-[1.4]"><b className="font-extrabold text-blocked">Blocked.</b> {explainProblems(LIMIT.problems).reasons.join(" ")}</p>
        <p className="mt-1 leading-[1.4] text-soft">Planted mistake: <s className="decoration-blocked">{LIMIT.wrong}</s></p>
      </div>
      <figcaption className="pt-2.5 pr-4 pb-1 pl-9 text-soft">Two lines from an invented note</figcaption>
    </figure>
  )
}
