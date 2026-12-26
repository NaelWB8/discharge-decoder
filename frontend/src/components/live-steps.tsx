import { Fragment, useEffect, useState, type ReactNode } from "react"

import type { Reading } from "@/lib/api"
import { count, isEmpty } from "@/lib/entries"
import { sayModel, sayTime, sayWhat, states, STEPS, type Progress, type State } from "@/lib/progress"

const WORD: Record<State, string> = { later: "Not yet", now: "Happening now", done: "Done", stopped: "Stopped here" }

type Props = { progress: Progress; /** Set once the verdict is in. */ reading: Reading | null; own: boolean }

/**
 * Shape: the steps of "How it works", five of them, but live. Each is dashed until app.py reports that it happened.
 * The words are there at once. Only the arrow, and the light that crosses a finished step, move.
 */
export function LiveSteps({ progress: p, reading, own }: Props) {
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
      isEmpty(reading) ? <p className="font-bold">Nothing to check</p> : (
        <>
          <p className="text-2xl leading-[1.35] font-bold">{n.passed} passed</p>
          <p className={`text-2xl leading-[1.35] font-bold ${n.blocked ? "text-blocked" : ""}`}>{n.blocked} blocked</p>
          {n.skipped > 0 && <p className="text-2xl leading-[1.35] font-bold text-blocked">{n.skipped} skipped</p>}
        </>
      )
    ),
  ]

  return (
    <div data-guide="steps" className="rounded-panel">
      <ol className="grid grid-cols-1 min-[80rem]:grid-cols-5 min-[80rem]:gap-x-8">
        {STEPS.map((label, i) => (
          <Fragment key={label}>
          {/* In the order things happen. On wide screens it goes under the five, so none of them moves. */}
          {i === 4 && p.second && (
            <li className="min-[80rem]:order-last min-[80rem]:col-span-5 min-[80rem]:mt-5">
              <SecondTry second={p.second} waiting={!p.failed && !p.stopped} />
              <DownArrow drawn={state[4] !== "later"} className="min-[80rem]:hidden" />
            </li>
          )}
          <Step label={i === 0 && !own ? "The note" : label} turn={i} state={state[i]} next={state[i + 1]}>
            {body[i]}
            {/* The reason goes wherever it stopped, even before Gemini was asked. */}
            {state[i] === "stopped" && <p className="font-bold">{p.failed || "You stopped it. Gemini may already have the note."}</p>}
          </Step>
          </Fragment>
        ))}
      </ol>
    </div>
  )
}

/** The models tried so far, the one being asked, and how long that has really taken. */
const Asked = ({ ask, live }: { ask: NonNullable<Progress["ask"]>; live: boolean }) => (
  <>
    <Missed ask={ask} />
    {live && ask.asking && <p className="font-bold min-[80rem]:tracking-tight">{ask.missed.length ? "Trying" : "Asking"} {sayModel(ask.asking)}.</p>}
    {ask.model && <p>{sayModel(ask.model)} answered.</p>}
    {live && <Waited />}
  </>
)

const Missed = ({ ask }: { ask: NonNullable<Progress["ask"]> }) =>
  ask.missed.map((m) => <p key={m.model}>{sayModel(m.model)} {m.why}.</p>)

/** The words say it too, so neither the edge nor its colour is the only sign. Every edge takes the same room, so nothing moves. */
const LOOK: Record<State, string> = {
  later: "card-outline border-dashed border-control text-soft",
  now: "card-outline border-action inset-ring-2 inset-ring-action",
  done: "card-outline",
  stopped: "card-blocked rounded-panel border border-blocked inset-ring-2 inset-ring-blocked",
}

type StepProps = { label: string; turn: number; state: State; next?: State; children: ReactNode }

function Step({ label, turn, state, next, children }: StepProps) {
  const done = state === "done"
  const verdict = turn === 4 && done
  const reached = next !== undefined && next !== "later"
  const style = { "--turn": Math.max(0, turn - 2) } as React.CSSProperties
  return (
    <li className="relative flex flex-col" aria-current={state === "now" ? "step" : undefined}>
      <div className={`relative isolate flex-1 overflow-hidden px-5 py-5 min-[80rem]:px-3.5 ${verdict ? "card" : LOOK[state]}`}>
        {done && <span aria-hidden style={{ ...style, "--shine": verdict ? "var(--note)" : "var(--glow)" } as React.CSSProperties} className="shine" />}
        <h2 className="leading-tight font-bold text-pretty min-[80rem]:min-h-[2.5em]">{label}</h2>
        <p className={`mt-1.5 text-small ${state === "later" ? "" : "font-bold"}`}>{WORD[state]}</p>
        <div className="mt-1 text-small text-pretty empty:hidden">{children}</div>
      </div>
      {next && (
        <>
          <span aria-hidden className="absolute top-6 -right-7 h-4 w-6 max-[79.99rem]:hidden">
            <Across className="stroke-(--line)" />
            {reached && <span style={style} className="step-arrow absolute inset-0"><Across className="stroke-foreground" /></span>}
          </span>
          <DownArrow drawn={reached} style={style} className="min-[80rem]:hidden" />
        </>
      )}
    </li>
  )
}

const Across = ({ className }: { className: string }) => (
  <svg viewBox="0 0 24 16" fill="none" className={`absolute inset-0 h-4 w-6 ${className}`} strokeWidth={2}><path d="M0 8H22M15.5 1.5L22 8L15.5 14.5" /></svg>
)

const DownArrow = ({ drawn, style, className }: { drawn: boolean; style?: React.CSSProperties; className: string }) => (
  <span aria-hidden className={`relative my-2 ml-6 block h-7 w-4 ${className}`}>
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
    <div className={`relative isolate overflow-hidden px-5 py-5 text-small ${LOOK[ended || !waiting ? "done" : "now"]}`}>
      {ended === "used" && <span aria-hidden style={{ "--shine": "var(--glow)" } as React.CSSProperties} className="shine" />}
      <h2 className="text-base leading-tight font-bold">Second try</h2>
      <p className="mt-1.5">Gemini was asked again about {sayWhat(second)}.</p>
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
  return <p aria-hidden className="min-h-[1.5em] text-soft">{seconds >= 3 && `${seconds} seconds so far`}</p>
}
