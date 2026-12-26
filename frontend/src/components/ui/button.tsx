import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const buttonVariants = cva(
  "inline-flex min-h-12 items-center justify-center gap-2.5 pill border-2 border-primary px-[min(1.5rem,7vw)] py-2 wrap-anywhere text-base font-semibold data-disabled:cursor-default data-disabled:text-soft",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground transition-[background-color,scale] duration-150 not-data-disabled:hover:bg-soft data-disabled:text-primary-foreground",
        plain: "fill-hover bg-paper text-primary",
        text: "border-transparent px-3 underline decoration-1 underline-offset-4 not-data-disabled:hover:decoration-[3px]",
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
