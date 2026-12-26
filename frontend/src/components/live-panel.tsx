import { Arrow } from "@/components/arrow"
import { buttonVariants } from "@/components/ui/button"
import { explainProblems } from "@/lib/evidence"
import { PREVIEW } from "@/lib/examples"

/** Shape: a dark panel that leads to the live demo page. The three boxes hold fixed words, never an answer from the AI. */
export function LivePanel() {
  const { note, plain, blocked } = PREVIEW
  return (
    <section id="demo" aria-labelledby="demo-title" className="scroll-mt-0 pt-12 pb-14 split:pt-16 split:pb-20">
      <div className="panel grid grid-cols-1 items-center gap-x-14 gap-y-10 rounded-panel bg-foreground py-10 text-paper [--ring:var(--paper)] max-split:px-5 min-[72rem]:grid-cols-2 split:py-16">
        <div>
          <h2 id="demo-title" className="text-headline font-medium text-balance">Watch a note get decoded, live</h2>
          <p className="mt-5 max-w-[46ch] text-lg text-pretty">
            Pick an invented note, or type your own. Gemini rewrites it, then Python code checks every line. A short guide
            shows you around.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href="/demo?guide=1" className={buttonVariants({ className: "min-h-14 text-lg max-split:w-full" })}>Start the live demo<Arrow /></a>
            <a href="/demo?note=own" className={buttonVariants({ variant: "plain", className: "border-paper min-h-14 text-lg max-split:w-full" })}>Use your own note</a>
          </div>
        </div>

        <figure className="text-foreground">
          <p className="rounded-panel bg-note px-6 py-4 font-mono leading-[1.5]">{note}</p>
          <span aria-hidden className="ml-10 block h-6 w-1 bg-note" />
          <div className="rounded-panel bg-paper px-6 py-4">
            <p className="text-[1.375rem] leading-[1.3] font-medium text-pretty">{plain}</p>
            <p className="mt-1 font-semibold text-soft">Passed</p>
          </div>
          <span aria-hidden className="ml-10 block h-6 w-1 bg-note" />
          <div className="relative rounded-panel bg-blocked-bg py-4 pr-6 pl-12">
            <span aria-hidden className="absolute inset-y-4 left-5 w-2.5 rounded-full bg-blocked" />
            <p className="font-mono leading-[1.5]">{blocked.note}</p>
            <p className="mt-1"><b className="font-extrabold text-blocked">Blocked.</b> {explainProblems(blocked.problems).reasons.join(" ")}</p>
            <p className="mt-1 text-soft">Planted mistake: <s className="decoration-blocked">{blocked.wrong}</s></p>
          </div>
          <figcaption className="mt-3 text-paper">Two lines from an invented note</figcaption>
        </figure>
      </div>
    </section>
  )
}
