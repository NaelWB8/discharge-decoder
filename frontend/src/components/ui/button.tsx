import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const buttonVariants = cva(
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-transparent px-4 py-2 text-base font-[550] transition-colors data-disabled:cursor-default data-disabled:text-soft",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-foreground",
        plain: "bg-paper text-primary hover:border-primary",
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
