import { Switch as SwitchPrimitive } from "@base-ui/react/switch"
import { cn } from "cn"

function Switch({ className, ...props }: SwitchPrimitive.Root.Props) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border-2 border-control bg-field p-0.5 data-checked:border-picked data-checked:bg-picked",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="size-6 rounded-full bg-control transition-transform duration-150 data-checked:translate-x-6 data-checked:bg-(--picked-text) motion-reduce:transition-none"
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
