import { Arrow } from "@/components/arrow"
import { buttonVariants } from "@/components/ui/button"
import { explainProblems } from "@/lib/evidence"
import { PREVIEW } from "@/lib/examples"

/** Leads to the live demo page. The example holds fixed words, never an answer from the AI. */
export function LivePanel() {
  const { note, plain, blocked } = PREVIEW
  return (
    <section id="demo" aria-labelledby="demo-title" className="glow px-side py-section [--at:0_-16%_0_46%] max-[72rem]:[--at:36%_-30%_0_0]">
      <div className="grid grid-cols-1 items-center gap-x-16 gap-y-12 min-[72rem]:grid-cols-2">
        <div>
          <h2 id="demo-title" className="text-section text-balance">Watch a note get decoded, <em className="key-phrase">live</em></h2>
          <p className="mt-5 max-w-[34rem] text-intro text-pretty text-soft">
            Pick an invented note, or type your own. Gemini rewrites it, then Python code checks every line. A short guide
            shows you around.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <a href="/demo?guide=1" className={buttonVariants({ className: "min-h-14 px-7 text-[1.25rem] max-[40rem]:w-full" })}>Start the live demo<Arrow /></a>
            <a href="/demo?note=own" className={buttonVariants({ variant: "plain", className: "min-h-14 px-7 text-[1.25rem] max-[40rem]:w-full" })}>Use your own note</a>
          </div>
        </div>

        <figure className="card p-5 split:p-7">
          <p className="card-note px-5 py-3.5 font-mono text-small leading-[1.6]">{note}</p>
          <div className="px-1 pt-3.5 pb-6">
            <p className="font-bold">Passed</p>
            <p className="sentence mt-0.5">{plain}</p>
          </div>
          <p className="card-note px-5 py-3.5 font-mono text-small leading-[1.6]">{blocked.note}</p>
          <p className="px-1 pt-3.5 pb-2 font-bold text-blocked">Blocked</p>
          <div className="card-blocked px-5 py-4">
            <p>{explainProblems(blocked.problems).reasons.join(" ")}</p>
            <p className="mt-1.5 text-small text-soft">Planted mistake: <s className="decoration-blocked">{blocked.wrong}</s></p>
          </div>
          <figcaption className="mt-4 px-1 text-small text-soft">Two lines from an invented note</figcaption>
        </figure>
      </div>
    </section>
  )
}
