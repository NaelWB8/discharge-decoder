import { Arrow } from "@/components/arrow"
import { Logo } from "@/components/logo"
import { buttonVariants } from "@/components/ui/button"
import { explainProblems } from "@/lib/evidence"
import { DECODED, PLANTED } from "@/lib/examples"

const LIMIT = PLANTED[1]

/** The title page: what this is, one button, and an example beside it. */
export function Intro() {
  return (
    <div className="glow px-side pt-6 pb-20 [--at:0_2%_0_20%] max-[80rem]:[--at:34%_-40%_0_-10%] split:pt-7 split:pb-28 min-[80rem]:flex min-[80rem]:min-h-[min(100svh-6.5rem,52rem)] min-[80rem]:flex-col min-[80rem]:justify-center">
      <Dots />
      <div className="grid grid-cols-1 items-center gap-x-16 gap-y-14 min-[80rem]:grid-cols-[40.5rem_minmax(0,1fr)]">
        <div>
          <Logo className="mb-4 size-12 split:mb-5" />
          <h1 className="text-title">Hospital discharge notes in <em className="key-phrase">plain language</em></h1>
          <p className="mt-6 max-w-[36rem] text-intro text-pretty text-soft">
            When you leave hospital, you may get a note about your medicines, your next visit and when to get help. It can
            be hard to read. This demo turns three invented notes into everyday words and checks every sentence.
          </p>
          <a href="/demo?guide=1" className={buttonVariants({ className: "mt-8 min-h-14 px-7 text-[1.25rem]" })}>
            Start the live demo
            <Arrow />
          </a>
        </div>
        <Proof />
      </div>
    </div>
  )
}

/** One decoded line and one blocked one. Fixed words, never from the AI. */
function Proof() {
  return (
    <figure className="lean w-full max-w-[34rem] card p-5 split:p-6 min-[80rem]:justify-self-end">
      <div className="px-1">
        <p className="font-mono text-small text-soft">{DECODED.note}</p>
        <p className="sentence mt-1.5">{DECODED.plain}</p>
      </div>
      <div className="mt-5 card-blocked px-5 py-4">
        <p className="font-mono text-small leading-[1.5]">{LIMIT.note}</p>
        <p className="mt-2 text-small"><b className="font-bold text-blocked">Blocked.</b> {explainProblems(LIMIT.problems).reasons.join(" ")}</p>
        <p className="mt-2 text-small text-soft">Planted mistake: <s className="decoration-blocked">{LIMIT.wrong}</s></p>
      </div>
      <figcaption className="mt-4 px-1 text-small text-soft">Two lines from an invented note</figcaption>
    </figure>
  )
}

/** From the left and the top of the title page. They stay in the empty strips above and below everything. */
const DOTS = [
  [26, "1.2rem"], [70, "1.4rem"], [31, "2.1rem"], [46, "1.6rem"], [63, "2rem"], [78, "1.1rem"], [91, "2rem"],
  [5, "calc(100% - 2.4rem)"], [17, "calc(100% - 1.3rem)"], [36, "calc(100% - 2.8rem)"], [44, "calc(100% - 1.5rem)"],
  [69, "calc(100% - 1.8rem)"], [83, "calc(100% - 2.7rem)"], [95, "calc(100% - 1.4rem)"],
]

const Dots = () => (
  <div aria-hidden className="print:hidden">
    {DOTS.map(([left, top], i) => <span key={i} className="dot" style={{ left: `${left}%`, top, "--turn": i } as React.CSSProperties} />)}
  </div>
)
