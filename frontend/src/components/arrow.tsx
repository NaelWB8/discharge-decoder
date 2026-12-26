/** Slides a few pixels when its button is pointed at. The words beside it stay still. */
export function Arrow({ down = false }: { down?: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 16"
      fill="none"
      className="arrow size-4 shrink-0 stroke-current"
      strokeWidth={2}
      style={down ? ({ "--slide": "0 5px" } as React.CSSProperties) : undefined}
    >
      <path d={down ? "M8 1V14M2 8.5L8 14.5L14 8.5" : "M1 8H14M8.5 2L14.5 8L8.5 14"} />
    </svg>
  )
}
