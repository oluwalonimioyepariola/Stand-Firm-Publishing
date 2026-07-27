import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  [
    "group/button relative inline-flex shrink-0 items-center justify-center gap-2 rounded-md",
    "border border-transparent font-sans text-sm font-medium whitespace-nowrap",
    "transition-[background-color,border-color,color,opacity] duration-150 ease-out outline-none select-none",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass-400",
    "disabled:pointer-events-none disabled:opacity-45",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  ].join(" "),
  {
    variants: {
      variant: {
        default:
          "bg-brass-400 text-[#14161d] hover:bg-brass-300 active:bg-brass-400",
        outline:
          "border-line-strong bg-transparent text-fg hover:border-white/25 hover:bg-white/5",
        brass:
          "border-line-brass bg-brass-400/10 text-brass-300 hover:bg-brass-400/16 hover:border-brass-400/50",
        secondary:
          "bg-ink-750 text-fg hover:bg-ink-700",
        ghost:
          "bg-transparent text-fg-muted hover:bg-white/5 hover:text-fg",
        destructive:
          "border-bad/25 bg-bad/10 text-bad hover:bg-bad/18",
        link:
          "h-auto rounded-none px-0 text-brass-300 underline-offset-4 hover:text-brass-200 hover:underline",
        paper:
          "bg-paper-50 text-paper-ink hover:bg-white",
      },
      size: {
        sm: "h-8 px-3 text-[0.8125rem]",
        default: "h-10 px-4",
        lg: "h-11 px-6 text-[0.9375rem]",
        xl: "h-12 px-7 text-[0.9375rem]",
        icon: "size-10",
        "icon-sm": "size-8",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
