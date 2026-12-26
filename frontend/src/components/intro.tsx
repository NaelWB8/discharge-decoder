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
          <p className="max-w-[17ch] text-section font-semibold text-balance">Hospital discharge notes in plain language</p>
          <a
            href="#demo"
            className={buttonVariants({ variant: "plain" })}
            // Tabbing back here when the demo is on top would leave the focus hidden underneath it.
            onFocus={() => scrollY > 0 && scrollTo({ top: 0, behavior: "instant" })}
          >
            See a note decoded
            <svg aria-hidden viewBox="0 0 16 16" fill="none" className="size-4 stroke-current" strokeWidth={2}>
              <path d="M8 1V14M2 8.5L8 14.5L14 8.5" />
            </svg>
          </a>
        </div>
        <h1 className="text-title font-bold whitespace-nowrap">Discharge <br />Decoder</h1>
        <Columns className="title-column" />
      </div>
    </header>
  )
}
