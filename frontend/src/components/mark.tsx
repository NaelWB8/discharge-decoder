import type { Entry } from "@/lib/entries"

const WORD = { passed: "Passed", blocked: "Blocked", skipped: "Skipped" }

/** What code found, in a word, between the note and the plain version. Only for light cards: the red is too dark for the page. */
export const Mark = ({ status, className = "" }: { status: Entry["status"]; className?: string }) => (
  <p className={`font-bold ${status === "passed" ? "" : "text-blocked"} ${className}`}>{WORD[status]}</p>
)
