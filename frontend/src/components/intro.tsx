import { Arrow } from "@/components/arrow"
import { Columns } from "@/components/sweep"
import { buttonVariants } from "@/components/ui/button"

/** The title page. It stays where it is while the demo slides up over it. */
export function Intro() {
  return (
    <header className="intro flex min-h-svh flex-col">
      <aside aria-label="Notice" className="bg-foreground px-side py-3 text-paper">
        Reading demo with invented notes. Not medical advice. Ask your doctor or pharmacist about your own care.
      </aside>
      <div className="relative flex flex-1 flex-col justify-between gap-12 bg-note px-side pt-6 pb-5 split:pt-9">
        <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-6">
          <div>
            <p className="max-w-[17ch] text-section font-semibold text-balance">Hospital discharge notes in plain language</p>
            <p className="mt-4 max-w-[46ch] text-lg text-pretty">
              When you leave hospital, you may get a note about your medicines, your next visit and when to get help. It can
              be hard to read. This demo turns three invented notes into everyday words and checks every sentence.
            </p>
          </div>
          <a
            href="#demo"
            className={buttonVariants()}
            // Tabbing back here when the demo is on top would leave the focus hidden underneath it.
            onFocus={() => scrollY > 0 && scrollTo({ top: 0, behavior: "instant" })}
          >
            See a note decoded
            <Arrow down />
          </a>
        </div>
        <h1 className="-ml-[0.06em] text-title font-semibold whitespace-nowrap">Discharge <br /><span className="block split:text-right">Decoder</span></h1>
        <Columns className="title-column" />
      </div>
    </header>
  )
}
