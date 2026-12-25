import { useRef } from "react"
import { Dialog as SheetPrimitive } from "@base-ui/react/dialog"
import { cn } from "cn"

import { Button } from "@/components/ui/button"

const Sheet = SheetPrimitive.Root

/** Slides over the plain side on wide screens, and up from the bottom on phones. */
function SheetContent({ className, children, ...props }: SheetPrimitive.Popup.Props) {
  // Focus starts on the panel itself, so a phone opens it at the top and a screen reader reads the title.
  const popup = useRef<HTMLDivElement>(null)
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Backdrop
        data-slot="sheet-overlay"
        className="fixed inset-0 z-50 bg-foreground/25 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none"
      />
      <SheetPrimitive.Popup
        ref={popup}
        initialFocus={popup}
        data-slot="sheet-content"
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 max-h-[85svh] overflow-y-auto overscroll-contain border-t-2 border-foreground bg-paper px-5 pt-5 pb-8 text-base transition-opacity duration-150 outline-none data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none split:inset-y-0 split:right-0 split:left-auto split:max-h-none split:w-[min(36rem,60vw)] split:border-t-0 split:border-l-2 split:px-8 split:pt-7",
          className
        )}
        {...props}
      >
        {children}
        <SheetPrimitive.Close render={<Button variant="plain" className="absolute top-4 right-5 border-primary split:top-6 split:right-8" />}>Close</SheetPrimitive.Close>
      </SheetPrimitive.Popup>
    </SheetPrimitive.Portal>
  )
}

const SheetTitle = SheetPrimitive.Title
const SheetDescription = SheetPrimitive.Description

export { Sheet, SheetContent, SheetTitle, SheetDescription }
