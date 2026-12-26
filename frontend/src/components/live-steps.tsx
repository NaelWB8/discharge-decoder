import { Fragment, useEffect, useState, type ReactNode } from "react"

import type { Reading } from "@/lib/api"
import { count } from "@/lib/entries"
import { sayModel, sayTime, sayWhat, states, STEPS, type Progress, type State } from "@/lib/progress"

const WORD: Record<State, string> = { later: "Not yet", now: "Happening now", done: "Done", stopped: "Stopped here" }

type Props = { progress: Progress; /** Set once the verdict is in. */ reading: Reading | null }

/**
 * Shape: the steps of "How it works", five of them, but live. Each is dim until app.py reports that it happened.
 * The words are there at once. Only the arrow, and the light that crosses a finished step, move.
 */
export function LiveSteps({ progress: p, reading }: Props) {
  const state = states(p)
  const n = reading && count(reading)
  const body: ReactNode[] = [
    p.lines !== null && <p>{p.lines} {p.lines === 1 ? "line" : "lines"} received.</p>,
    p.ask && <Asked ask={p.ask} live={state[1] === "now"} />,
    p.ask?.seconds != null && (
      <>
        <p className="font-bold">It took {sayTime(p.ask.seconds)}.</p>
        <p>{p.ask.sentences} {p.ask.sentences === 1 ? "sentence" : "sentences"} to check.</p>
      </>
    ),
    <>
      <p>No AI in this step.</p>
      {p.check === "done" && <p>It took {sayTime(p.checkSeconds)}.</p>}
    </>,
    n && (
      n.passed + n.blocked === 0 ? <p className="text-lg font-bold">Nothing to check</p> : (
        <>
          <p className="text-2xl leading-[1.3] font-extrabold">{n.passed} passed</p>
          <p className={`text-2xl leading-[1.3] font-extrabold ${n.blocked ? "text-blocked" : ""}`}>{n.blocked} blocked</p>
          {n.skipped > 0 && <p className="text-2xl leading-[1.3] font-extrabold text-blocked">{n.skipped} skipped</p>}
        </>
      )
    ),
  ]

  return (
    <div className="px-side pb-12">
      <ol className="grid grid-cols-1 min-[80rem]:grid-cols-5 min-[80rem]:gap-x-3">
        {STEPS.map((label, i) => (
          <Fragment key={label}>
          {/* In the order things happen. On wide screens it goes under the five, so none of them moves. */}
          {i === 4 && p.second && (
            <li className="mt-2 min-[80rem]:order-last min-[80rem]:col-span-5 min-[80rem]:mt-5">
              <SecondTry second={p.second} waiting={!p.failed && !p.stopped} />
              <DownArrow drawn={state[4] !== "later"} className="min-[80rem]:hidden" />
            </li>
          )}
          <Step label={label} turn={i} state={state[i]} next={state[i + 1]}>
            {body[i]}
            {/* The reason goes wherever it stopped, even before Gemini was asked. */}
            {state[i] === "stopped" && <p className="font-bold">{p.failed || "You stopped it. Gemini may already have your note."}</p>}
          </Step>
          </Fragment>
        ))}
      </ol>
    </div>
  )
}

/** The same, for a sample note: two steps in a column where the plain version will be, and the second try if there is one. */
export function SampleSteps({ progress: p, failed }: { progress: Progress; failed: string }) {
  const answered = p.ask?.seconds != null
  const reads: State = answered ? "done" : failed ? "stopped" : "now"
  const checks: State = p.check === "done" ? "done" : !answered ? "later" : failed ? "stopped" : "now"
  return (
    <div className="max-w-[34rem]">
      <ol>
        <Step label="Gemini reads" turn={1} state={reads} next={checks} column>
          {p.ask && <Asked ask={p.ask} live={reads === "now"} />}
          {reads === "stopped" && <p className="font-bold">{failed}</p>}
        </Step>
        <Step label="Code checks" turn={3} state={checks} column>
          <p>No AI in this step.</p>
          {p.check === "done" && <p>It took {sayTime(p.checkSeconds)}.</p>}
          {checks === "stopped" && <p className="font-bold">{failed}</p>}
        </Step>
      </ol>
      {p.second && <div className="mt-5"><SecondTry second={p.second} waiting={!failed} /></div>}
    </div>
  )
}

/** The models tried so far, the one being asked, and how long that has really taken. */
const Asked = ({ ask, live }: { ask: NonNullable<Progress["ask"]>; live: boolean }) => (
  <>
    <Missed ask={ask} />
    {live && ask.asking && <p className="font-bold">{ask.missed.length ? "Trying" : "Asking"} {sayModel(ask.asking)}.</p>}
    {ask.model && <p>{sayModel(ask.model)} answered.</p>}
    {live && <Waited />}
  </>
)

const Missed = ({ ask }: { ask: NonNullable<Progress["ask"]> }) =>
  ask.missed.map((m) => <p key={m.model}>{sayModel(m.model)} {m.why}.</p>)

const LOOK: Record<State, string> = {
  later: "border-2 border-dashed border-join text-soft",
  // The thicker border is taken from the padding, so the words stay where they are.
  now: "border-[6px] border-foreground px-4! py-3!",
  done: "border-2 border-foreground",
  stopped: "border-[6px] border-blocked bg-blocked-bg px-4! py-3!",
}

type StepProps = { label: string; turn: number; state: State; next?: State; /** Stacked at every width. */ column?: boolean; children: ReactNode }

function Step({ label, turn, state, next, column = false, children }: StepProps) {
  const done = state === "done"
  const dark = turn === 3 && done
  const reached = next !== undefined && next !== "later"
  const style = { "--turn": Math.max(0, turn - 2) } as React.CSSProperties
  return (
    <li className="flex flex-col" aria-current={state === "now" ? "step" : undefined}>
      <div className={`flex min-h-10 items-center gap-3 ${column ? "" : "min-[80rem]:min-h-16"}`}>
        <h3 className={`text-lg leading-tight font-bold ${state === "later" ? "text-soft" : ""}`}>{label}</h3>
        {next && !column && (
          <span aria-hidden className="relative mr-3 flex min-w-6 flex-1 items-center max-[79.99rem]:hidden">
            <Across className="text-(--line)" />
            {reached && <span style={style} className="step-arrow absolute inset-0 flex items-center"><Across /></span>}
          </span>
        )}
      </div>
      <div
        className={`relative isolate flex-1 overflow-hidden rounded-panel px-5 py-4 ${LOOK[state]} ${dark ? "bg-foreground text-paper" : ""} ${turn === 0 && done ? "bg-note" : ""}`}
      >
        {done && (
          <span
            aria-hidden
            style={{ ...style, "--shine": dark ? "var(--join)" : turn === 0 ? "var(--paper)" : "var(--note)" } as React.CSSProperties}
            className="shine"
          />
        )}
        <p className={state === "later" ? "" : "font-bold"}>{WORD[state]}</p>
        <div className="mt-1 text-pretty empty:hidden">{children}</div>
      </div>
      {next && <DownArrow drawn={reached} style={style} className={column ? "" : "min-[80rem]:hidden"} />}
    </li>
  )
}

const Across = ({ className = "" }: { className?: string }) => (
  <span className={`flex flex-1 items-center ${className}`}>
    <span className="h-0.5 flex-1 bg-current" />
    <svg viewBox="0 0 10 16" fill="none" className="-ml-2.5 h-4 w-2.5 stroke-current" strokeWidth={2}><path d="M1.5 1.5L8.5 8L1.5 14.5" /></svg>
  </span>
)

const DownArrow = ({ drawn, style, className }: { drawn: boolean; style?: React.CSSProperties; className: string }) => (
  <span aria-hidden className={`relative mt-2 ml-5 block h-7 w-4 ${className}`}>
    <Down className="stroke-(--line)" />
    {drawn && <span style={style} className="step-arrow-down absolute inset-0"><Down className="stroke-foreground" /></span>}
  </span>
)

const Down = ({ className }: { className: string }) => (
  <svg viewBox="0 0 16 28" fill="none" className={`absolute inset-0 h-7 w-4 ${className}`} strokeWidth={2}><path d="M8 0V26M1.5 19.5L8 26.5L14.5 19.5" /></svg>
)

/** Only here if Gemini really got a second try. */
function SecondTry({ second, waiting }: { second: NonNullable<Progress["second"]>; waiting: boolean }) {
  const { ended, seconds, asking } = second
  return (
    <div className={`relative isolate overflow-hidden rounded-panel border-foreground ${ended ? "border-2 px-5 py-4" : "border-[6px] px-4 py-3"}`}>
      {ended === "used" && <span aria-hidden style={{ "--shine": "var(--note)" } as React.CSSProperties} className="shine" />}
      <h3 className="text-lg font-bold">Second try</h3>
      <p>Gemini was asked again about {sayWhat(second)}.</p>
      <Missed ask={second} />
      {asking && waiting && <p className="font-bold">Asking {sayModel(asking)}.</p>}
      {!ended && waiting && seconds === null && <Waited />}
      {seconds !== null && <p>It answered after {sayTime(seconds)}. A new sentence is used only if it passes the same check.</p>}
      {ended === "failed" && <p className="font-bold">No answer this time, so the first result stands.</p>}
    </div>
  )
}

/** The real time since the request was sent, so a long wait doesn't look stuck. It doesn't move any step along. */
function Waited() {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    const started = performance.now()
    const timer = setInterval(() => setSeconds(Math.floor((performance.now() - started) / 1000)), 250)
    return () => clearInterval(timer)
  }, [])
  // Its line is kept from the start, so nothing jumps when it appears.
  return <p aria-hidden className="min-h-[1.55em] text-soft">{seconds >= 3 && `${seconds} seconds so far`}</p>
}
