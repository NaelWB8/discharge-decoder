import { useEffect, useState, type RefObject } from "react"

type Props = {
  containerRef: RefObject<HTMLElement | null>
  fromRef: RefObject<HTMLElement | null>
  toRef: RefObject<HTMLElement | null>
}

/**
 * Magic UI's Animated Beam (MIT, public/UI-LICENSES.txt), cut down for this page.
 * The original loops for ever and needs the motion library. This one plays once, in CSS, and the plain line
 * underneath is always there, so nothing is lost with reduced motion.
 */
export function Beam({ containerRef, fromRef, toRef }: Props) {
  const [line, setLine] = useState("")

  useEffect(() => {
    const [container, from, to] = [containerRef.current, fromRef.current, toRef.current]
    if (!container || !from || !to) return
    const draw = () => {
      const box = container.getBoundingClientRect()
      const a = from.getBoundingClientRect()
      const b = to.getBoundingClientRect()
      const stacked = b.top >= a.bottom
      const [x1, y1, x2, y2] = stacked
        ? [a.left + 24, a.bottom, a.left + 24, b.top - 2]
        : [a.right, a.top + a.height / 2, b.left - 12, b.top + b.height / 2]
      setLine(`M ${x1 - box.left},${y1 - box.top} L ${x2 - box.left},${y2 - box.top}`)
    }
    // Watches the words too, because they change width when the font arrives.
    const observer = new ResizeObserver(draw)
    for (const element of [container, from, to]) observer.observe(element)
    return () => observer.disconnect()
  }, [containerRef, fromRef, toRef])

  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible" fill="none">
      <path d={line} className="stroke-[#7f95ba]" strokeWidth={3} />
      <path d={line} pathLength={1} className="beam stroke-foreground" strokeWidth={3} />
    </svg>
  )
}
