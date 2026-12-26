import { useLayoutEffect, useRef, type ReactNode } from "react"

type Props = { title: ReactNode; children: ReactNode }

/**
 * The way from the title page into the first section. The title page stays where it is, and a mint shape rises over it with
 * the scroll and leaves again. All of the movement is in index.css ("cover-title" and "rise"). It never touches the scrolling.
 */
export function TitleCover({ title, children }: Props) {
  const page = useRef<HTMLDivElement>(null)
  const shape = useRef<HTMLDivElement>(null)

  // On phones the title page is taller than the screen, so it may only stop once its end has been seen. CSS can't know its size.
  useLayoutEffect(() => {
    const el = page.current!
    const measure = () => {
      el.parentElement!.style.setProperty("--title-start", `${el.parentElement!.getBoundingClientRect().top + scrollY}px`)
      el.parentElement!.style.setProperty("--title-height", `${el.offsetHeight}px`)
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    watch.observe(document.body)
    return () => watch.disconnect()
  }, [])

  return (
    <div className="relative">
      <div
        ref={page}
        className="cover-title"
        // Going back to the button with the keyboard: the browser thinks it's on screen, even when the shape is over it.
        onFocus={(e) => {
          const cover = shape.current!.firstElementChild!.getBoundingClientRect()
          if (e.target.matches(":focus-visible") && cover.height && cover.top < e.target.getBoundingClientRect().bottom + 8) scrollTo({ top: 0 })
        }}
      >
        {title}
      </div>
      <div ref={shape} aria-hidden className="rise"><div /></div>
      <div className="rise-next">{children}</div>
    </div>
  )
}
