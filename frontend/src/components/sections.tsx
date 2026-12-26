import { Marked } from "@/components/marked"
import { Edge } from "@/components/sweep"
import { explainProblems } from "@/lib/evidence"
import { DISCHARGED, FOLLOW_UP_DAYS, PLANTED, daysBetween } from "@/lib/examples"

const H2 = "text-section text-balance"
const LINK = "link"
const SECTION = "scroll-mt-0 py-14 split:py-20"

// Every figure was checked against the published paper. Keep the study details beside the numbers.
// Each bar is drawn to its own percentage. "of" is what 100 stands for when it isn't a percentage.
type Study = {
  claim: string
  who: string
  /** The paper gives a figure that rounds to this one. */
  rounded?: boolean
  bars: { value: number; label: string; of?: string }[]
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
      { value: 60, label: "could accurately describe their diagnosis" },
    ],
    rounded: true,
    source: "Horwitz et al., 2013",
    href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3836871/",
  },
  {
    claim: "Shorthand gets in the way.",
    who: "A US trial of 60 heart failure patients and 10 common abbreviations.",
    bars: [
      { value: 62, label: "of the abbreviations were understood by those shown only the shorthand" },
      { value: 95, label: "were understood by those shown the full words" },
    ],
    more: "For \"ED\", it was 67% against 100% for \"emergency department\".",
    source: "Trial in JAMA Network Open, 2022",
    href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9107024/",
  },
  {
    claim: "AI rewriting needs checking.",
    who: "Doctors reviewed 50 discharge summaries rewritten by AI, in 100 reviews.",
    bars: [{ value: 18, of: "100", label: "reviews raised safety concerns, mostly about things left out" }],
    source: "Zaretsky et al., 2024",
    href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10928500/",
  },
]

/** Shape: the claim and who was studied on the left, the figures drawn to scale on the right. */
export function Impact() {
  return (
    <section id="why" className={`${SECTION} border-t-2 border-foreground px-side`}>
      <h2 className={H2}>Why this matters</h2>
      <ul className="mt-10 split:mt-12">
        {STUDIES.map((s) => (
          <li key={s.href} className="grid grid-cols-1 gap-y-6 border-t py-8 split:grid-cols-[var(--inner)] split:py-10">
            <div>
              <h3 className="max-w-[18ch] text-plain font-semibold text-balance">{s.claim}</h3>
              <p className="mt-3 max-w-[34ch] text-pretty">{s.who}</p>
              <p className="mt-2"><a className={LINK} href={s.href}>{s.source}</a></p>
            </div>
            <div className="split:col-start-3 split:pl-8">
              <ul className="space-y-5">
                {s.bars.map((b) => (
                  <li key={b.label}>
                    <p>
                      <span className="block text-section font-extrabold">
                        {b.of ? `${b.value} of ${b.of}` : `${s.rounded ? "About " : ""}${b.value}%`}
                      </span>
                      <span className="text-lg">{b.label}</span>
                    </p>
                    <div aria-hidden className="mt-2 h-5 overflow-clip rounded-full border-2 border-foreground">
                      <div className="h-full rounded-r-full bg-foreground" style={{ width: `${b.value}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
              {s.more && <p className="mt-4 text-lg">{s.more}</p>}
            </div>
          </li>
        ))}
      </ul>
      <p className="border-t pt-6 text-lg font-semibold">These studies didn't test Discharge Decoder.</p>
    </section>
  )
}

/** Shape: two by two. Each note line runs down into a red bar, with the wrong sentence stopped below it. */
export function Mistakes() {
  return (
    <section id="mistakes" className={`${SECTION} border-t-2 border-foreground px-side`}>
      <h2 className={H2}>Four planted mistakes, all blocked</h2>
      <p className="mt-3 max-w-[62ch] text-lg text-pretty">
        These wrong sentences are part of the project's tests. Switch on "Plant known mistakes" above the demo to see them
        blocked live.
      </p>

      <ol className="mt-10 grid grid-cols-1 gap-x-16 gap-y-14 split:mt-12 split:grid-cols-2">
        {PLANTED.map((p) => {
          const { inNote, inSentence } = explainProblems(p.problems)
          return (
            // Subgrid keeps the red bars of a pair level, however long the note lines are.
            <li key={p.name} className="grid grid-cols-1 split:row-span-4 split:grid-rows-subgrid split:gap-y-0">
              <h3 className="mb-3 text-plain font-semibold">{p.name}</h3>
              <div className="rounded-box bg-note px-5 pt-3 pb-5">
                <p className="text-soft">The note says</p>
                <p className="mt-1 font-mono text-lg leading-[1.6]">
                  <Marked text={p.note} find={inNote} className="mark" />
                </p>
              </div>
              <div aria-hidden>
                <div className="ml-8 h-7 w-[3px] bg-foreground" />
                <div className="h-3 rounded-full bg-blocked" />
              </div>
              <div className="pt-4">
                <p className="text-soft">The wrong sentence</p>
                <p className="mt-1">
                  <s className="decoration-blocked">
                    <Marked text={p.wrong} find={inSentence} className="font-bold text-blocked" />
                  </s>
                </p>
                <p className="mt-3 text-soft">The rule it breaks</p>
                <p className="mt-1 text-lg font-semibold text-pretty">{p.rule}</p>
              </div>
            </li>
          )
        })}
      </ol>

      <p className="mt-14 max-w-[62ch] text-lg text-pretty">
        The AI must also quote the line it is explaining, and that quote has to be in the note. If it skips an
        instruction, the app shows the note's own line and says it was skipped.
      </p>
    </section>
  )
}

/** Shape: a dark, full-width band. The wrong sentence is struck through and never the largest text. */
export function RealMistake() {
  return (
    <section className="panel relative overflow-clip rounded-panel bg-foreground py-14 text-paper max-split:px-5 split:py-24">
      <Edge className="band-edge" />
      <h2 className={H2}>A mistake the AI made by itself</h2>
      <div className="mt-8 grid grid-cols-1 gap-y-8 split:mt-12 split:grid-cols-[var(--inner)]">
        <div>
          <div className="rounded-box bg-note px-5 pt-3 pb-5 text-foreground">
            <p className="text-soft">The note says</p>
            <p className="mt-1 font-mono text-[1.375rem] leading-[1.45]">Amoxicillin 500 mg PO TID x 5 days.</p>
          </div>
          <div aria-hidden className="ml-8 h-7 w-[3px] bg-paper" />
          <div aria-hidden className="h-3 rounded-full bg-blocked" />
          <div className="mt-1 rounded-box bg-blocked-bg px-5 py-4 text-foreground">
            <p className="text-[1.375rem] leading-tight font-extrabold text-blocked">Blocked</p>
            <p className="mt-2 text-lg">
              <s className="decoration-blocked">
                Take <strong className="font-extrabold text-blocked">1 pill</strong> of Amoxicillin 500 mg by mouth 3 times a day for 5 days.
              </s>
            </p>
          </div>
        </div>
        <div className="max-w-[48ch] space-y-4 text-plain split:col-start-3 split:pl-8 text-pretty">
          <p>Gemini 3.5 Flash-Lite wrote the blocked sentence during testing.</p>
          <p>The note never says how many pills to take, so the checker blocked the sentence. It's now one of the tests.</p>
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
    <section id="dates" className={`${SECTION} grid grid-cols-1 gap-y-8 px-side split:grid-cols-[var(--inner)]`}>
      <div>
        <h2 className={H2}>Dates come from code</h2>
        <p className="mt-4 max-w-[48ch] text-lg text-pretty">
          The note says <span className="font-mono">See your GP in 2 weeks</span>. Code counts 14 days from the discharge
          date. The AI never works out a date.
        </p>
        <p className="mt-4 max-w-[48ch] text-lg text-pretty">
          This one lands on a Sunday. The app always says to confirm the day with your clinic.
        </p>
        <p className="mt-4 max-w-[48ch] text-lg text-pretty">
          If a note only says <span className="font-mono">F/u with GP</span>, the app says that no date was given and
          to ask the clinic.
        </p>
      </div>

      <div className="split:col-start-3 split:pl-8">
        <div aria-hidden className="mb-1 grid grid-cols-7 text-center text-soft">
          {[..."SMTWTFS"].map((d, n) => <span key={n}>{d}</span>)}
        </div>
        <ol className="grid grid-cols-7 gap-1 split:gap-1.5" aria-label="Counting 14 days from 20 December 2026 to 3 January 2027">
          {days.map((d, n) => {
            const first = n === 0
            const last = n === days.length - 1
            const look = first ? "bg-foreground text-paper" : last ? "bg-marker" : ""
            return (
              <li key={n} className={`flex min-h-16 flex-col items-center justify-center rounded-xl border border-soft split:min-h-24 split:rounded-box ${look}`}>
                <span className={first || last ? "text-2xl leading-tight font-bold" : "text-lg"}>{d.getDate()}</span>
                {(first || d.getDate() === 1 || last) && <span className="leading-none">{month(d)}</span>}
              </li>
            )
          })}
        </ol>
        <dl className="mt-5 grid gap-x-4 gap-y-1 text-lg split:grid-cols-[auto_1fr] max-split:[&>dd+dt]:mt-2">
          <dt className="text-soft">Discharged</dt>
          <dd className="font-semibold">Sunday, 20 December 2026</dd>
          <dt className="text-soft">See your GP</dt>
          <dd><span className="mark">Sunday, 3 January 2027</span></dd>
        </dl>
      </div>
    </section>
  )
}

/** Shape: each limit on the left, what it means for the reader on the right. */
export function Limits() {
  const limits = [
    ["It can miss a change in meaning.", "It compares words, and it doesn't understand them. If a note says swelling spreads \"from foot to knee\", a sentence saying \"from knee to foot\" still passes. Always read the original line too."],
    ["It can block a good sentence.", "If it doesn't know a word or some shorthand, it blocks the sentence and shows the note's own words."],
    ["It has only been tested on invented notes.", "There are three full notes and some single lines. No clinician has reviewed them."],
    ["It reads typed English notes.", "It doesn't read handwriting."],
    ["It won't rewrite your own note.", "The AI reads only the three sample notes, because reviewers may see what is sent to its free service. You can test one made-up line, and that goes to the checker only."],
    ["It gives no medical advice.", "This is a reading demo. Ask your doctor or pharmacist about your own care."],
  ]
  return (
    <section id="limits" className={`${SECTION} border-t-2 border-foreground px-side`}>
      <h2 className={H2}>What it can't do</h2>
      <dl className="mt-10 split:mt-12">
        {limits.map(([what, why]) => (
          <div key={what} className="grid grid-cols-1 gap-y-2 border-t py-6 split:grid-cols-[var(--inner)] split:py-8">
            <dt className="max-w-[22ch] text-plain font-semibold text-balance">{what}</dt>
            <dd className="max-w-[44ch] text-plain text-pretty split:col-start-3 split:pl-8">{why}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="border-t-2 border-foreground px-side py-10">
      <p>Made for ForgeHacks December 2026. Plain language by Google Gemini.</p>
      <p className="mt-2 max-w-[65ch] text-soft">
        The idea of letting code supply the figures comes from <a className={LINK} href="https://devpost.com/software/prakira">Prakira</a>.
        Built with React and shadcn/ui, and set in <a className={LINK} href="/OFL.txt">Geist</a>.{" "}
        <a className={LINK} href="/LICENSES.txt">Library licences</a> and{" "}
        <a className={LINK} href="/UI-LICENSES.txt">interface code licence</a>.
      </p>
    </footer>
  )
}
