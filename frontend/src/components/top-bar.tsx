import { useEffect, useState } from "react"

const LINKS = [
  ["about", "What this is"],
  ["demo", "Live demo"],
  ["how", "How it works"],
  ["try", "Fool the checker"],
  ["mistakes", "Mistakes"],
  ["dates", "Dates"],
  ["limits", "Limits"],
]

/** The links stay at the top while scrolling, and the section being read is underlined. On phones they scroll sideways. */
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
    <>
    {/* On smaller screens the name scrolls away and only the links stay. */}
    <header className="bg-background px-side min-[80rem]:hidden">{NAME}</header>
    <nav aria-label="Page" className="top-strip flex items-center justify-between gap-8 overflow-x-auto px-side whitespace-nowrap">
      <div className="max-[80rem]:hidden">{NAME}</div>
      <div className="flex gap-6 text-small font-semibold">
        {LINKS.map(([id, label]) => (
          <a key={id} href={`#${id}`} aria-current={current === id ? "location" : undefined} className="bar-link">
            {label}
          </a>
        ))}
      </div>
    </nav>
    </>
  )
}

/** No element has this id on purpose: browsers then go to the very top. */
const NAME = <a href="#top" className="bar-link inline-flex text-[1.375rem] font-bold tracking-[-0.01em] no-underline">Discharge Decoder</a>
