import { Arrow } from "@/components/arrow"
import { DECODED } from "@/lib/examples"

/** For someone who has never heard of this: what a discharge note is, what the site does with it, and what to do here. */
export function About() {
  return (
    <section id="about" aria-labelledby="about-title" className="px-side pt-[clamp(4rem,2.96rem+4.42vw,6.5rem)]">
      <h2 id="about-title" className="text-section text-balance">What is this website?</h2>
      <div className="mt-5 max-w-copy space-y-4 text-intro text-pretty text-soft">
        <p>
          A discharge note is what a hospital writes when you go home: which medicines to take, who to see next and when to
          get help. It can be full of medical shorthand.
        </p>
        <p className="text-foreground">
          Discharge Decoder shows how a note could be turned into plain words, for patients and the people who help them.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 items-center gap-y-5 card p-5 split:mt-12 split:grid-cols-[36%_5rem_minmax(0,1fr)] split:p-8">
        <div className="card-note px-5 py-4 split:px-6 split:py-5">
          <h3 className="label">The note says</h3>
          <p className="mt-1 font-mono leading-[1.5]">{DECODED.note}</p>
        </div>
        <div aria-hidden className="flex justify-center max-split:hidden"><Arrow /></div>
        <div className="max-split:px-1">
          <h3 className="label">In plain words</h3>
          <p className="sentence mt-1">{DECODED.plain}</p>
        </div>
      </div>

      <div className="mt-12 split:mt-16">
        <h3 className="card-title">What you can do here</h3>
        <ul className="mt-4 max-w-copy list-disc space-y-3 pl-5 text-pretty marker:text-soft">
          <li><a className="link" href="/demo?guide=1">Pick one of three invented notes</a> and read it beside its plain version.</li>
          <li>See which sentences were blocked. AI writes them, then code compares each one with the note.</li>
          <li>Follow the next steps, print what to ask about, and add dates and regular medicines to Google Calendar.</li>
          <li><a className="link" href="/demo?note=own">Decode your own made-up note</a>. It is sent to Google Gemini.</li>
        </ul>
      </div>
    </section>
  )
}
