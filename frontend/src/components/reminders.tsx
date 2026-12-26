import { useId, useState } from "react"

import { Arrow } from "@/components/arrow"
import { buttonVariants } from "@/components/ui/button"
import { followUpLink, medicineLink, noReminder } from "@/lib/calendar"
import type { Entry } from "@/lib/entries"

function GoogleLink({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={buttonVariants()}>
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
      <Arrow />
    </a>
  )
}

/** Under a follow-up that has a date. */
export function AddFollowUp({ entry }: { entry: Entry }) {
  // A planted sentence that got through must not reach a calendar.
  const href = entry.planted && entry.status === "passed" ? null : followUpLink(entry)
  return href && <p className="mt-4"><GoogleLink href={href}>Add to Google Calendar</GoogleLink></p>
}

/** Under a medicine that passed. The note gives no clock times, so the boxes start empty and the person fills them in. */
export function AddMedicine({ entry, discharged }: { entry: Entry; discharged: string | null }) {
  const id = useId()
  const reminder = entry.reminder
  const [open, setOpen] = useState(false)
  const [first, setFirst] = useState(discharged ?? "")
  const [times, setTimes] = useState<string[]>([])

  if (!reminder) return null
  if ("why" in reminder) {
    const why = noReminder(reminder.why)
    return why && <p className="mt-2 text-small text-soft">{why}</p>
  }

  const slots = Array.from({ length: reminder.times }, (_, n) => times[n] ?? "")
  const filled = slots.every(Boolean) && Boolean(first)
  const repeated = new Set(slots.filter(Boolean)).size < slots.filter(Boolean).length
  const ready = filled && !repeated ? [...slots].sort() : null
  const field = "mt-1.5 block min-h-12 max-w-full rounded-full border-2 border-control bg-field px-5 text-small font-normal tabular-nums"

  return (
    <div className="mt-4">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className={buttonVariants({ variant: open ? "plain" : "default" })}
      >
        {open ? "Close calendar reminders" : "Add reminders to Google Calendar"}
        <span className="sr-only"> for {entry.name}</span>
      </button>
      <div id={id} hidden={!open} className="mt-6 max-w-[38rem] border-t border-(--note-edge) pt-5">
        <p>
          The note doesn't give clock times. Choose {reminder.times === 1 ? "one that fits" : `${reminder.times} that fit`} the
          instruction above, or ask your pharmacist.
        </p>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-4">
          <label className="text-small font-semibold">
            First day
            <input type="date" value={first} onChange={(e) => setFirst(e.target.value)} className={field} />
          </label>
          {slots.map((time, n) => (
            <label key={n} className="text-small font-semibold">
              {reminder.times === 1 ? "Time each day" : `Time ${n + 1}`}
              <input
                type="time"
                value={time}
                onChange={(e) => setTimes(slots.map((t, i) => (i === n ? e.target.value : t)))}
                className={field}
              />
            </label>
          ))}
        </div>
        {discharged && <p className="mt-3 text-small text-soft">The first day starts as the discharge date in the note. Change it if yours is different.</p>}
        <p className="mt-2 text-small text-soft">
          {reminder.days
            ? `Each reminder repeats for ${reminder.days} ${reminder.days === 1 ? "day" : "days"}, as the note says.`
            : "The note gives no end date, so each reminder repeats every day until you delete it. Ask your doctor or pharmacist when to stop."}
        </p>
        <div role="status" className="mt-4">
          {repeated ? (
            <p className="font-bold">Two of the times are the same. Choose a different time for each.</p>
          ) : ready ? (
            <p>{ready.length === 1 ? "Your reminder is ready." : `Add all ${ready.length}. Each opens its own event.`} Google may alert you before the time you chose. Check "Notification" there.</p>
          ) : (
            <p>{reminder.times === 1 ? "The link appears" : "The links appear"} here once every box is filled in.</p>
          )}
        </div>
        {ready && (
          <ul className="mt-3 flex flex-wrap gap-3">
            {ready.map((time, n) => (
              <li key={time}>
                <GoogleLink href={medicineLink(entry, reminder, first, time, n + 1)}>{`Add ${time} to Google Calendar`}</GoogleLink>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
