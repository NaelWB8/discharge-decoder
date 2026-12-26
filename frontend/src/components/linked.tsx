import type { LinkedPiece } from "@/lib/evidence"

type Props = {
  pieces: LinkedPiece[]
  picked: number | null
  onPick: (link: number | null) => void
  side: "note" | "plain"
}

/**
 * Text whose words are joined to the words on the other side. Pointing at, tapping or tabbing to one picks out both.
 * Only the plain side takes keyboard focus, so nobody has to tab through each pair twice.
 */
export function Linked({ pieces, picked, onPick, side }: Props) {
  return pieces.map(({ text, link, other }, i) => {
    if (link === null) return text
    const on = picked === link
    const changed = text.toLowerCase() !== other.toLowerCase()
    // The note's words turn yellow, like every source highlight. The plain ones turn to ink, so yellow stays the note's.
    const look = on ? (side === "note" ? "mark-word" : "picked-word") : changed ? "same" : "same-copied"
    return (
      <span
        key={i}
        className={`cursor-pointer ${look}`}
        onPointerEnter={(e) => e.pointerType === "mouse" && onPick(link)}
        onPointerLeave={(e) => e.pointerType === "mouse" && onPick(null)}
        onClick={(e) => {
          onPick(link)
          // The rest of the sentence opens the details panel. A word only shows its partner.
          if (side === "plain") e.stopPropagation()
        }}
        {...(side === "plain" && {
          role: "button",
          tabIndex: 0,
          "aria-label": changed ? `${text}, "${other}" in the note` : text,
          onFocus: () => onPick(link),
          onBlur: () => onPick(null),
        })}
      >
        {text}
      </span>
    )
  })
}
