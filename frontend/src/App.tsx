import { About } from "@/components/about"
import { Challenge } from "@/components/challenge"
import { HowItWorks } from "@/components/how-it-works"
import { Intro } from "@/components/intro"
import { LivePanel } from "@/components/live-panel"
import { Opening } from "@/components/opening"
import { Dates, Footer, Impact, Limits, Mistakes, RealMistake } from "@/components/sections"
import { Edge } from "@/components/sweep"
import { TopBar } from "@/components/top-bar"

/** The home page. Nothing here asks Gemini anything: that happens on the live demo page. */
export default function App() {
  return (
    <>
      <Intro />

      {/* Everything from here on is one sheet that slides up over the title page. */}
      <div className="relative z-10 bg-paper">
        <Edge className="rise-edge" />
        <TopBar />
        <main>
          <About />
          <div className="pt-3 min-[84rem]:flex">
            <Opening />
            <p className="max-w-[72ch] px-side text-lg text-pretty split:mt-5 min-[84rem]:mt-3 min-[84rem]:pl-10">
              AI rewrites the instructions. Code blocks a sentence if its numbers or words don't match the note.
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
      </div>
    </>
  )
}
