import type { Reminder } from "./api"
import type { Entry } from "./entries"

// Links that open Google Calendar with an event filled in. Nothing is sent until the person follows one, and nothing is
// saved until they press Save there, so there is no sign-in and no access to anyone's calendar.
// The address format: https://github.com/InteractionDesignFoundation/add-event-to-calendar-docs (services/google.md)
const GOOGLE = "https://calendar.google.com/calendar/render"

const DEMO = "From Discharge Decoder, a reading demo with invented notes. Not medical advice."
const MINUTES = 15

const two = (n: number) => String(n).padStart(2, "0")
const day = (d: Date) => `${d.getUTCFullYear()}${two(d.getUTCMonth() + 1)}${two(d.getUTCDate())}`
const minute = (d: Date) => `${day(d)}T${two(d.getUTCHours())}${two(d.getUTCMinutes())}00`
// UTC only so that the sums ignore clock changes. The link has no time zone, so Google uses the calendar's own.
const at = (date: string, time = "00:00") => new Date(`${date}T${time}:00Z`)
const later = (d: Date, minutes: number) => new Date(d.getTime() + minutes * 60_000)

function link(text: string, dates: string, details: string[], recur?: string) {
  const query = new URLSearchParams({ action: "TEMPLATE", text, dates, details: [...details, DEMO].join("\n\n") })
  if (recur) query.set("recur", recur)
  return `${GOOGLE}?${query}`
}

/** An all-day event, because the note gives no time. The date is the one timeline.py worked out. */
export function followUpLink(entry: Entry) {
  if (!entry.date) return null
  const start = at(entry.date)
  return link("Demo note: follow-up due, confirm the day", `${day(start)}/${day(later(start, 24 * 60))}`, [
    `The note says: ${entry.source}`,
    "Code counted this day from the discharge date. It isn't a booked appointment. Confirm the day and time with your clinic.",
  ])
}

/** One event for one of the day's times, repeated daily. The person chose the time and the first day. */
export function medicineLink(entry: Entry, { times, days }: { times: number; days: number | null }, first: string, time: string, turn: number) {
  const start = at(first, time)
  return link(
    `Demo note: ${entry.name}${times > 1 ? ` (${turn} of ${times} each day)` : ""}`,
    `${minute(start)}/${minute(later(start, MINUTES))}`,
    [`The note says: ${entry.source}`, "The time was chosen by the person who added this. The note doesn't give one."],
    `RRULE:FREQ=DAILY${days ? `;COUNT=${days}` : ""}`
  )
}

/** Why a medicine has no reminder, in plain words. */
export const noReminder = (why: Extract<Reminder, { why: string }>["why"]) =>
  why === "as_needed" ? "Not for the calendar: this one is only taken if needed."
    : why === "unclear" ? "Not for the calendar: code can't turn this line into regular daily times."
      : null // Stopped. The sentence already says so.
