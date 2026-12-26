import { Toggle as TogglePrimitive } from "@base-ui/react/toggle"
import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group"
import { cn } from "cn"

function ToggleGroup({ className, ...props }: ToggleGroupPrimitive.Props) {
  return (
    <ToggleGroupPrimitive
      data-slot="toggle-group"
      className={cn("flex flex-wrap gap-2", className)}
      {...props}
    />
  )
}

function ToggleGroupItem({ className, ...props }: TogglePrimitive.Props) {
  return (
    <TogglePrimitive
      data-slot="toggle-group-item"
      className={cn(
        // Room for the tick is always there, so picking one moves nothing.
        "relative inline-flex min-h-12 items-center pill lift lift-plain lift-choice tick px-6 py-2 text-left text-[1.125rem] leading-[1.4] font-semibold split:px-7",
        className
      )}
      {...props}
    />
  )
}

export { ToggleGroup, ToggleGroupItem }
