import { About } from "@/components/about"
import { Challenge } from "@/components/challenge"
import { HowItWorks } from "@/components/how-it-works"
import { Intro } from "@/components/intro"
import { LivePanel } from "@/components/live-panel"
import { Opening } from "@/components/opening"
import { Dates, Footer, Impact, Limits, Mistakes, RealMistake } from "@/components/sections"
import { TitleCover } from "@/components/title-cover"
import { TopBar } from "@/components/top-bar"

/** The home page. Nothing here asks Gemini anything: that happens on the live demo page. */
export default function App() {
  return (
    <>
      <aside aria-label="Notice" className="bg-(--deep) px-side py-2.5 text-center text-small text-pretty max-split:text-left">
        Reading demo with invented notes. Not medical advice. Ask your doctor or pharmacist about your own care.
      </aside>
      <TopBar />
      <main>
        <TitleCover title={<Intro />}><About /></TitleCover>
        <div className="pt-12 split:pt-16"><Opening /></div>
        <div className="px-side pt-[clamp(4rem,2.96rem+4.42vw,6.5rem)]">
          <p className="max-w-[56rem] text-section text-pretty">
            AI rewrites the instructions. Code blocks a sentence if its <em className="key-phrase">numbers or words</em> don't match the note.
          </p>
        </div>
        <LivePanel />
        <HowItWorks />
        <Impact />
        <Challenge />
        <Mistakes />
        <RealMistake />
        <Dates />
        <Limits />
      </main>
      <Footer />
    </>
  )
}
