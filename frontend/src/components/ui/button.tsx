import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const buttonVariants = cva(
  "relative inline-flex min-h-12 items-center justify-center gap-2.5 pill px-[min(1.5rem,7vw)] py-2 wrap-anywhere text-[1.125rem] leading-[1.4] font-semibold data-disabled:cursor-default",
  {
    variants: {
      variant: {
        default: "lift lift-main glint",
        plain: "lift lift-plain glint",
        text: "px-3 underline decoration-1 underline-offset-4 not-data-disabled:hover:decoration-[3px] data-disabled:text-soft",
      },
    },
    defaultVariants: { variant: "default" },
  }
)

function Button({
  className,
  variant,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
