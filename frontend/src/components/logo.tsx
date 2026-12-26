type LogoProps = { className?: string }

/**
 * Uneven blocks from the note fit into one smooth shape. For dark green only: index.html has the version on a tile, for the tab.
 * Hidden from screen readers, because the name is always written out as text.
 */
export function Logo({ className = "size-6" }: LogoProps) {
  return (
    <svg aria-hidden data-logo viewBox="0 0 24 24" className={`shrink-0 ${className}`}>
      <path d="M0 0h3v6H0zM0 9h9v6H0zM0 18h6v6H0z" className="fill-(--note) print:fill-foreground" />
      <path d="M6 0h6a12 12 0 0 1 0 24H9v-6h3V6H6z" className="fill-(--action) print:fill-foreground" />
    </svg>
  )
}

/** The logo and the name, as one link to the top of the main page. */
export function Brand({ href }: { href: string }) {
  return (
    <a href={href} className="bar-link inline-flex gap-2.5 text-[1.375rem] font-bold tracking-[-0.01em] no-underline">
      <Logo />
      Discharge Decoder
    </a>
  )
}
