import { useRef } from "react"
import { Dialog as SheetPrimitive } from "@base-ui/react/dialog"
import { cn } from "cn"

import { Button } from "@/components/ui/button"

const Sheet = SheetPrimitive.Root

/** Uncovered from the right on wide screens and from the bottom on phones. Its words stay still. */
function SheetContent({ className, children, ...props }: SheetPrimitive.Popup.Props) {
  // Focus starts on the panel itself, so a phone opens it at the top and a screen reader reads the title.
  const popup = useRef<HTMLDivElement>(null)
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Backdrop
        data-slot="sheet-overlay"
        className="fixed inset-0 z-50 bg-foreground/25 transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none"
      />
      <SheetPrimitive.Popup
        ref={popup}
        initialFocus={popup}
        data-slot="sheet-content"
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 max-h-[85svh] overflow-y-auto overscroll-contain rounded-t-panel border-t-2 border-foreground bg-paper px-5 pt-5 pb-8 text-base uncover outline-none split:inset-y-3 split:right-3 split:left-auto split:max-h-none split:w-[min(36rem,60vw)] split:rounded-panel split:border-2 split:px-8 split:pt-7",
          className
        )}
        {...props}
      >
        {children}
        <SheetPrimitive.Close render={<Button variant="plain" className="absolute top-4 right-5 split:top-6 split:right-8" />}>Close</SheetPrimitive.Close>
      </SheetPrimitive.Popup>
    </SheetPrimitive.Portal>
  )
}

const SheetTitle = SheetPrimitive.Title
const SheetDescription = SheetPrimitive.Description

export { Sheet, SheetContent, SheetTitle, SheetDescription }
