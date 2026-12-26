import { Arrow } from "@/components/arrow"

const NOTE = "Amoxicillin 500 mg PO TID x 5 days."
const PLAIN = "Take Amoxicillin 500 mg by mouth 3 times a day for 5 days."

/** For someone who has never heard of this: what a discharge note is, what the site does with it, and what to do here. */
export function About() {
  return (
    <section id="about" aria-labelledby="about-title" className="scroll-mt-0 border-b-2 border-foreground py-10 split:py-14">
      <div className="grid grid-cols-1 gap-y-4 px-side split:grid-cols-[var(--inner)]">
        <h2 id="about-title" className="text-section font-bold text-balance">What is this website?</h2>
        <div className="max-w-[52ch] space-y-3 text-lg text-pretty split:col-start-3 split:pl-8">
          <p>
            A discharge note is what a hospital writes when you go home: which medicines to take, who to see next and when to
            get help. It can be full of medical shorthand.
          </p>
          <p className="font-semibold">
            Discharge Decoder shows how a note could be turned into plain words, for patients and the people who help them.
          </p>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 split:mt-10 split:grid-cols-[var(--copy)]">
        <div className="bg-note px-side py-5 split:pr-8">
          <h3 className="text-soft">The note says</h3>
          <p className="mt-1 font-mono text-[1.375rem] leading-[1.45]">{NOTE}</p>
        </div>
        <div aria-hidden className="flex items-center justify-center max-split:hidden"><Arrow /></div>
        <div className="px-side py-5 split:pl-8">
          <h3 className="text-soft">In plain words</h3>
          <p className="mt-1 text-plain font-medium text-pretty">{PLAIN}</p>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-y-4 px-side split:mt-10 split:grid-cols-[var(--inner)]">
        <h3 className="text-plain font-bold">What you can do here</h3>
        <ul className="max-w-[52ch] list-disc space-y-2 pl-5 text-lg text-pretty split:col-start-3 split:ml-8">
          <li><a className="link" href="#demo">Pick one of three invented notes</a> and read it beside its plain version.</li>
          <li>See which sentences were blocked. AI writes them, then code compares each one with the note.</li>
          <li><a className="link" href="#next">Follow the next steps</a>, and add dates and regular medicines to Google Calendar.</li>
          <li><a className="link" href="#own">Decode your own made-up note</a>. It is sent to Google Gemini.</li>
        </ul>
      </div>
    </section>
  )
}
