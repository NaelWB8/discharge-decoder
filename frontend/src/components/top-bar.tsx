import { useEffect, useState } from "react"

const LINKS = [
  ["next", "Next steps"],
  ["try", "Fool the checker"],
  ["mistakes", "Mistakes"],
  ["dates", "Dates"],
  ["limits", "Limits"],
]

/** Stays at the top while scrolling and underlines the section being read. On phones the links scroll sideways. */
export function TopBar() {
  const [current, setCurrent] = useState("")

  useEffect(() => {
    const seen = new Set<string>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) seen.add(e.target.id)
          else seen.delete(e.target.id)
        }
        setCurrent(LINKS.find(([id]) => seen.has(id))?.[0] ?? "")
      },
      { rootMargin: "-35% 0px -64% 0px" } // a thin band a third of the way down the screen
    )
    for (const [id] of LINKS) {
      const section = document.getElementById(id)
      if (section) observer.observe(section)
    }
    return () => observer.disconnect()
  }, [])

  return (
    <div className="sticky top-0 z-20 flex items-center justify-between gap-8 overflow-x-auto border-b-2 border-foreground bg-paper px-side whitespace-nowrap">
      <p className="text-lg font-bold max-split:hidden">Discharge Decoder</p>
      <nav aria-label="Page" className="flex gap-6 font-semibold">
        {LINKS.map(([id, label]) => (
          <a key={id} href={`#${id}`} aria-current={current === id ? "location" : undefined} className="bar-link">
            {label}
          </a>
        ))}
      </nav>
    </div>
  )
}
