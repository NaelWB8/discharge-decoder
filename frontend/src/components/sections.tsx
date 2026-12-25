import { Marked } from "@/components/marked"
import { explainProblems } from "@/lib/evidence"
import { DISCHARGED, FOLLOW_UP_DAYS, PLANTED, daysBetween } from "@/lib/examples"

const H2 = "text-section font-bold text-balance"

// Every figure was checked against the published paper. Keep the study details beside the numbers.
const STUDIES = [
  {
    claim: "Patients can leave without understanding.",
    found:
      "In a US study of 395 patients aged 65 and over, about 96% said they understood why they had been in hospital. About 60% could accurately describe their diagnosis.",
    source: "Horwitz et al., 2013",
    href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3836871/",
  },
  {
    claim: "Shorthand gets in the way.",
    found:
      "In a US trial of 60 heart failure patients, those shown 10 common abbreviations understood 62% of them. Those shown the full words understood 95%. For \"ED\", it was 67% against 100% for \"emergency department\".",
    source: "Trial in JAMA Network Open, 2022",
    href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9107024/",
  },
  {
    claim: "AI rewriting needs checking.",
    found:
      "Doctors reviewed 50 discharge summaries rewritten by AI. Of their 100 reviews, 18 raised safety concerns, mostly about things left out.",
    source: "Zaretsky et al., 2024",
    href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10928500/",
  },
]

/** Shape: a large statement on the left, its evidence on the right. */
export function Impact() {
  return (
    <section id="why" className="scroll-mt-0 bg-paper px-side py-14 split:py-20">
      <h2 className={H2}>Why this matters</h2>
      <ul className="mt-8 space-y-10 split:mt-10 split:space-y-12">
        {STUDIES.map((s) => (
          <li key={s.href} className="grid gap-x-16 gap-y-3 split:grid-cols-[2fr_3fr]">
            <h3 className="max-w-[18ch] text-plain font-semibold wrap-anywhere text-balance">{s.claim}</h3>
            <div className="max-w-[62ch]">
              <p className="text-lg text-pretty">{s.found}</p>
              <p className="mt-2">
                <a className="underline underline-offset-4" href={s.href}>
                  {s.source}
                </a>
              </p>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-10 text-soft">These studies didn't test Discharge Decoder.</p>
    </section>
  )
}

/** Shape: a wide table, one mistake per row. */
export function Mistakes() {
  return (
    <section id="mistakes" className="scroll-mt-8 px-side pt-16 split:pt-24">
      <h2 className={H2}>Four planted mistakes, all blocked</h2>
      <p className="mt-3 max-w-[62ch] text-lg text-pretty">
        These wrong sentences are part of the project's tests. Switch on "Plant known mistakes" above the demo to see them
        blocked live.
      </p>

      <ol className="mt-8 split:mt-10">
        {PLANTED.map((p) => {
          const { inNote, inSentence } = explainProblems(p.problems)
          return (
            <li key={p.name} className="grid gap-x-8 gap-y-3 border-t py-6 split:grid-cols-[4fr_4fr_3fr]">
              <h3 className="text-lg font-bold split:col-span-3">{p.name}</h3>
              <div>
                <p className="text-soft">The note says</p>
                <p className="mt-1 font-mono leading-[1.6]">
                  <Marked text={p.note} find={inNote} className="mark" />
                </p>
              </div>
              <div>
                <p className="text-soft">The wrong sentence</p>
                <p className="mt-1">
                  <s className="decoration-blocked">
                    <Marked text={p.wrong} find={inSentence} className="font-bold text-blocked" />
                  </s>
                </p>
              </div>
              <div>
                <p className="text-soft">The rule it breaks</p>
                <p className="mt-1 font-semibold">{p.rule}</p>
              </div>
            </li>
          )
        })}
      </ol>

      <div className="border-t pt-6">
        <p className="max-w-[62ch] text-lg text-pretty">
          The AI must also quote the line it is explaining, and that quote has to be in the note. If it skips an
          instruction, the app shows the note's own line and says it was skipped.
        </p>
      </div>
    </section>
  )
}

/** Shape: a dark, full-width band. The wrong sentence is struck through and never the largest text. */
export function RealMistake() {
  return (
    <section className="mt-16 bg-foreground px-side py-14 text-paper split:mt-24 split:py-24">
      <h2 className="text-headline font-bold text-balance">A mistake the AI made by itself</h2>
      <div className="mt-6 grid gap-x-16 gap-y-8 split:mt-10 split:grid-cols-2">
        <p className="max-w-[36ch] text-plain text-pretty">
          <span className="font-bold">Blocked: </span>
          <s>
            Take <strong className="font-extrabold">1 pill</strong> of Amoxicillin 500 mg by mouth 3 times a day for 5 days.
          </s>
        </p>
        <div className="max-w-[62ch] space-y-4 text-lg text-pretty">
          <p>
            Gemini 3.5 Flash-Lite wrote this during testing. The note says{" "}
            <span className="font-mono">Amoxicillin 500 mg PO TID x 5 days.</span>
          </p>
          <p>It never says how many pills to take, so the checker blocked the sentence. It's now one of the tests.</p>
        </div>
      </div>
    </section>
  )
}

/** Shape: a small calendar beside the words. */
export function Dates() {
  const days = daysBetween(DISCHARGED, FOLLOW_UP_DAYS)
  const month = (d: Date) => d.toLocaleDateString("en-GB", { month: "short" })
  return (
    <section
      id="dates"
      className="grid scroll-mt-8 gap-x-16 gap-y-8 px-side pt-16 split:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] split:pt-24"
    >
      <div>
        <h2 className={H2}>Dates come from code</h2>
        <p className="mt-3 max-w-[48ch] text-lg text-pretty">
          The note says <span className="font-mono text-base">See your GP in 2 weeks</span>. Code counts 14 days from
          the discharge date. The AI never works out a date.
        </p>
        <p className="mt-4 max-w-[48ch] text-pretty">
          This one lands on a Sunday. The app always says to confirm the day with your clinic.
        </p>
        <p className="mt-4 max-w-[48ch] text-pretty">
          If a note only says <span className="font-mono">F/u with GP</span>, the app says that no date was given and
          to ask the clinic.
        </p>
      </div>

      <div>
        <div aria-hidden className="mb-1 grid grid-cols-7 gap-1 text-center text-soft">
          {[..."SMTWTFS"].map((d, n) => <span key={n}>{d}</span>)}
        </div>
        <ol className="grid grid-cols-7 gap-1" aria-label="Counting 14 days from 20 December 2026 to 3 January 2027">
          {days.map((d, n) => {
            const first = n === 0
            const last = n === days.length - 1
            const look = first ? "bg-foreground text-paper" : last ? "bg-marker" : "bg-paper"
            return (
              <li key={n} className={`flex min-h-16 flex-col items-center justify-center split:min-h-20 ${look}`}>
                <span className={first || last ? "text-lg font-bold" : ""}>{d.getDate()}</span>
                {(first || d.getDate() === 1 || last) && <span className="leading-none">{month(d)}</span>}
              </li>
            )
          })}
        </ol>
        <dl className="mt-4 grid gap-x-4 gap-y-1 split:grid-cols-[auto_1fr] max-split:[&>dd+dt]:mt-2">
          <dt className="text-soft">Discharged</dt>
          <dd className="font-semibold">Sunday, 20 December 2026</dd>
          <dt className="text-soft">See your GP</dt>
          <dd><span className="mark font-bold">Sunday, 3 January 2027</span></dd>
        </dl>
      </div>
    </section>
  )
}

/** Shape: plain statements in two columns on white. */
export function Limits() {
  const limits = [
    ["It can miss a change in meaning.", "If the numbers and key words still match, a wrong sentence can pass. Always read the original line too."],
    ["It has only been tested on three invented notes.", "No clinician has reviewed them."],
    ["It reads typed English notes.", "It doesn't read handwriting."],
    ["You can't paste your own note here.", "The demo uses a free AI service whose inputs may be read by reviewers."],
  ]
  return (
    <section id="limits" className="mt-16 scroll-mt-0 bg-paper px-side py-14 split:mt-24 split:py-20">
      <h2 className={H2}>What it can't do</h2>
      <ul className="mt-8 grid gap-x-16 gap-y-8 split:grid-cols-2">
        {limits.map(([what, why]) => (
          <li key={what} className="max-w-[48ch]">
            <p className="text-lg font-bold">{what}</p>
            <p className="mt-1">{why}</p>
          </li>
        ))}
      </ul>
      <p className="mt-10 max-w-[62ch] text-lg">
        This is a reading demo and gives no medical advice. Ask your doctor or pharmacist about your own care.
      </p>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="px-side py-10">
      <p>Made for ForgeHacks December 2026. Plain language by Google Gemini.</p>
      <p className="mt-2 max-w-[65ch] text-soft">
        The idea of letting code supply the figures comes from{" "}
        <a className="underline underline-offset-4" href="https://devpost.com/software/prakira">Prakira</a>.
        Built with React, shadcn/ui and Magic UI, and set in{" "}
        <a className="underline underline-offset-4" href="/OFL.txt">Atkinson Hyperlegible</a>.{" "}
        <a className="underline underline-offset-4" href="/LICENSES.txt">Library licences</a>{" "}
        and{" "}
        <a className="underline underline-offset-4" href="/UI-LICENSES.txt">interface code licences</a>
      </p>
    </footer>
  )
}
