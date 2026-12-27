import { Mark } from "@/components/mark"
import { Marked } from "@/components/marked"
import { explainProblems } from "@/lib/evidence"
import { DISCHARGED, FOLLOW_UP_DAYS, PLANTED, daysBetween } from "@/lib/examples"

const H2 = "text-section text-balance"
const INTRO = "mt-5 max-w-copy text-intro text-pretty text-soft"
const LINK = "link text-foreground"

// Every figure was checked against the published paper. Keep the study details beside the numbers.
// Each bar is drawn to its own percentage. "of" is what 100 stands for when it isn't a percentage.
type Study = {
  claim: string
  who: string
  /** The paper gives a figure that rounds to this one. "key" marks the bar that shows the problem. */
  rounded?: boolean
  bars: { value: number; label: string; of?: string; key?: boolean }[]
  more?: string
  source: string
  href: string
}

const STUDIES: Study[] = [
  {
    claim: "Patients can leave without understanding.",
    who: "A US study of 395 patients aged 65 and over.",
    bars: [
      { value: 96, label: "said they understood why they had been in hospital" },
      { value: 60, key: true, label: "could accurately describe their diagnosis" },
    ],
    rounded: true,
    source: "Horwitz et al., 2013",
    href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3836871/",
  },
  {
    claim: "Shorthand gets in the way.",
    who: "A US trial of 60 heart failure patients and 10 common abbreviations.",
    bars: [
      { value: 62, key: true, label: "of the abbreviations were understood by those shown only the shorthand" },
      { value: 95, label: "were understood by those shown the full words" },
    ],
    more: "For \"ED\", it was 67% against 100% for \"emergency department\".",
    source: "Trial in JAMA Network Open, 2022",
    href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9107024/",
  },
  {
    claim: "AI rewriting needs checking.",
    who: "Doctors reviewed 50 discharge summaries rewritten by AI, in 100 reviews.",
    bars: [{ value: 18, key: true, of: "100", label: "reviews raised safety concerns, mostly about things left out" }],
    source: "Zaretsky et al., 2024",
    href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10928500/",
  },
]

/** Shape: each claim, then its figures drawn to scale, a large number beside each bar. The figures never count up. */
export function Impact() {
  return (
    <section id="why" className="glow px-side py-section [--at:40%_-22%_12%_36%]">
      <h2 className={H2}>Why this matters</h2>
      <ul className="mt-10 space-y-16 split:mt-14 split:space-y-20">
        {STUDIES.map((s) => (
          <li key={s.href}>
            <h3 className="card-title">{s.claim}</h3>
            <p className="mt-1.5 max-w-copy text-small text-pretty text-soft">
              {s.who} <a className="link text-foreground" href={s.href}>{s.source}</a>
            </p>
            <ul className="mt-6 space-y-8">
              {s.bars.map((b) => (
                <li key={b.label} className="grid grid-cols-1 items-center gap-x-8 split:grid-cols-[17rem_minmax(0,1fr)]">
                  {/* One number in marigold for each study: the one that shows the problem. */}
                  <p className={`split:text-right ${b.key ? "text-action" : "text-soft"}`}>
                    {s.rounded && <span className="block text-small font-semibold text-soft">About{" "}</span>}
                    <span className="text-figure">{b.value}{!b.of && "%"}</span>
                    {b.of && <span className="text-2xl font-semibold text-foreground">{" "}of {b.of}</span>}
                  </p>
                  <div className="max-split:mt-2">
                    <div aria-hidden className="h-5 overflow-clip rounded-full bg-(--track) inset-ring inset-ring-control/60">
                      <div className={`h-full rounded-full ${b.key ? "bg-action" : "bg-soft"}`} style={{ width: `${b.value}%` }} />
                    </div>
                    <p className="mt-2.5 text-pretty">{b.label}</p>
                  </div>
                </li>
              ))}
            </ul>
            {s.more && <p className="mt-6 max-w-copy text-pretty split:ml-[19rem]">{s.more}</p>}
          </li>
        ))}
      </ul>
      <p className="mt-16 font-semibold">These studies didn't test Discharge Decoder.</p>
    </section>
  )
}

/** Shape: two by two. On each card the note's line, then the wrong sentence it stopped, then the rule. */
export function Mistakes() {
  return (
    <section id="mistakes" className="px-side py-section">
      <h2 className={H2}>Four planted mistakes, <em className="key-phrase">all blocked</em></h2>
      <p className={INTRO}>
        These wrong sentences are part of the project's tests. Switch on "Plant known mistakes" above the demo to see them
        blocked live.
      </p>

      <ol className="mt-10 grid grid-cols-1 gap-5 split:mt-12 split:grid-cols-2">
        {PLANTED.map((p) => {
          const { inNote, inSentence } = explainProblems(p.problems)
          return (
            // Subgrid keeps the boxes of a pair level, however long the note lines are.
            <li key={p.name} className="card grid grid-cols-1 gap-y-3 px-5 py-6 split:row-span-4 split:grid-rows-subgrid split:px-7">
              <h3 className="card-title">{p.name}</h3>
              <div className="card-note px-5 py-4">
                <p className="text-small text-soft">The note says</p>
                <p className="mt-0.5 font-mono text-small leading-[1.6]">
                  <Marked text={p.note} find={inNote} className="mark" />
                </p>
              </div>
              <div className="card-blocked px-5 py-4">
                <p className="text-small text-soft">The wrong sentence</p>
                <p className="mt-0.5">
                  <s className="decoration-blocked">
                    <Marked text={p.wrong} find={inSentence} className="font-bold text-blocked" />
                  </s>
                </p>
              </div>
              <div className="pt-1">
                <p className="text-small text-soft">The rule it breaks</p>
                <p className="mt-0.5 font-semibold text-pretty">{p.rule}</p>
              </div>
            </li>
          )
        })}
      </ol>

      <p className="mt-10 max-w-copy text-pretty">
        The AI must also quote the line it is explaining, and that quote has to be in the note. If it skips an
        instruction, the app shows the note's own line and says it was skipped.
      </p>
    </section>
  )
}

/** Shape: one line of the demo's card. The wrong sentence is struck through and never the largest text. */
export function RealMistake() {
  return (
    <section className="px-side py-section">
      <h2 className={H2}>A mistake the AI made by itself</h2>
      <div className="card line-grid mt-8 px-4 py-6 split:mt-12 split:px-8 split:py-9">
        <div className="card-note px-5 py-4">
          <p className="text-small text-soft">The note says</p>
          <p className="mt-0.5 font-mono text-small leading-[1.6]">Amoxicillin 500 mg PO TID x 5 days.</p>
        </div>
        <Mark status="blocked" className="max-split:mt-3 max-split:px-1 split:self-center split:text-center" />
        <div className="card-blocked px-5 py-4 max-split:mt-2 split:px-6 split:py-5">
          <p>
            <s className="decoration-blocked">
              Take <strong className="font-bold text-blocked">1 pill</strong> of Amoxicillin 500 mg by mouth 3 times a day for 5 days.
            </s>
          </p>
          <div className="mt-3 max-w-[36rem] space-y-2 text-pretty">
            <p>Gemini 3.5 Flash-Lite wrote the blocked sentence during testing.</p>
            <p>The note never says how many pills to take, so the checker blocked the sentence. It's now one of the tests.</p>
          </div>
        </div>
      </div>
    </section>
  )
}

/** Shape: a calendar beside the words. */
export function Dates() {
  const days = daysBetween(DISCHARGED, FOLLOW_UP_DAYS)
  const month = (d: Date) => d.toLocaleDateString("en-GB", { month: "short" })
  return (
    <section id="dates" className="glow px-side py-section [--at:8%_-24%_8%_44%] max-split:[--at:40%_-40%_4%_10%]">
      <div className="grid grid-cols-1 items-center gap-x-14 gap-y-10 split:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div>
          <h2 className={H2}>Dates come from <em className="key-phrase">code</em></h2>
          <div className="mt-5 max-w-copy space-y-4 text-intro text-pretty text-soft">
            <p>
              The note says <span className="font-mono text-foreground">See your GP in 2 weeks</span>. Code counts 14 days from the discharge
              date. The AI never works out a date.
            </p>
            <p>
              This one lands on a Sunday. The app always says to confirm the day with your clinic.
            </p>
            <p>
              If a note only says <span className="font-mono text-foreground">F/u with GP</span>, the app says that no date was given and
              to ask the clinic.
            </p>
          </div>
        </div>

        <div className="card px-4 py-6 split:p-7">
          <div aria-hidden className="mb-1.5 grid grid-cols-7 text-center text-small font-semibold text-soft">
            {[..."SMTWTFS"].map((d, n) => <span key={n}>{d}</span>)}
          </div>
          <ol className="grid grid-cols-7 gap-1 split:gap-1.5" aria-label="Counting 14 days from 20 December 2026 to 3 January 2027">
            {days.map((d, n) => {
              const first = n === 0
              const last = n === days.length - 1
              const look = first ? "border-(--note-edge) bg-note" : last ? "border-control bg-marker" : "border-transparent"
              return (
                <li key={n} className={`flex min-h-16 flex-col items-center justify-center rounded-2xl border tabular-nums ${look}`}>
                  <span className={first || last ? "text-2xl leading-tight font-bold" : ""}>{d.getDate()}</span>
                  {(first || d.getDate() === 1 || last) && <span className="text-small leading-none">{month(d)}</span>}
                </li>
              )
            })}
          </ol>
          <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3 border-t pt-5">
            <div>
              <dt className="text-small text-soft">Discharged</dt>
              <dd className="font-bold tabular-nums">Sunday, 20 December 2026</dd>
            </div>
            <div>
              <dt className="text-small text-soft">See your GP</dt>
              <dd className="tabular-nums"><span className="mark ml-0">Sunday, 3 January 2027</span></dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  )
}

/** Shape: one card for each limit, two by two. An odd one at the end fills its row. */
export function Limits() {
  const limits = [
    ["It can miss a change in meaning.", "It compares words, and it doesn't understand them. If a note says swelling spreads \"from foot to knee\", a sentence saying \"from knee to foot\" still passes. Always read the original line too."],
    ["It can miss a swapped \"and\" or \"or\".", "For a warning sign, \"fever and rash\" in the note can become \"fever or rash\" and still pass. We allow that because it means getting help sooner, but it says more than the note does. If a line already has an \"or\" in it, a second swapped word can also slip through."],
    ["It can block a good sentence.", "If it doesn't know a word or some shorthand, it blocks the sentence and shows the note's own words."],
    ["It has only been tested on invented notes.", "There are three full notes and some single lines. No clinician has reviewed them."],
    ["It reads typed English notes.", "It doesn't read handwriting."],
    ["It can't keep a real note private.", "What you type in \"Decode your own note\" is sent to Google Gemini, and people at Google may read it. Use a made-up note. This app doesn't save it."],
    ["It gives no medical advice.", "This is a reading demo. Ask your doctor or pharmacist about your own care."],
  ]
  return (
    <section id="limits" className="px-side py-section">
      <h2 className={H2}>What it can't do</h2>
      <dl className="mt-8 grid grid-cols-1 gap-5 split:mt-12 split:grid-cols-2">
        {limits.map(([what, why]) => (
          <div key={what} className="card-outline px-6 py-6 split:px-7 split:last:odd:col-span-2">
            <dt className="card-title text-balance">{what}</dt>
            <dd className="mt-2 text-pretty text-soft">{why}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="px-side pt-4 pb-14">
      <p>Made for ForgeHacks December 2026. Plain language by Google Gemini.</p>
      <p className="mt-2 max-w-copy text-small text-pretty text-soft">
        Built with React and shadcn/ui, and set in <a className={LINK} href="/OFL.txt">Geist</a> and <a className={LINK} href="/FUNNEL-OFL.txt">Funnel</a>.{" "}
        <a className={LINK} href="/LICENSES.txt">Library licences</a> and{" "}
        <a className={LINK} href="/UI-LICENSES.txt">interface code licence</a>.
      </p>
    </footer>
  )
}
