import { cut } from "@/lib/evidence"

/** Text with some words picked out. The words themselves are never changed. */
export function Marked({ text, find, className }: { text: string; find: RegExp[]; className: string }) {
  return cut(text, find).map((piece, i) =>
    piece.marked ? <span key={i} className={className}>{piece.text}</span> : piece.text
  )
}
