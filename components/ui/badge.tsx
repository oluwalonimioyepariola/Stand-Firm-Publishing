import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 font-sans text-[0.6875rem] font-semibold tracking-[0.08em] uppercase [&>svg]:size-3",
  {
    variants: {
      variant: {
        default: "border-line-brass bg-brass-400/10 text-brass-300",
        solid: "border-transparent bg-brass-400 text-[#14161d]",
        outline: "border-line-strong bg-transparent text-fg-muted",
        quiet: "border-transparent bg-white/6 text-fg-muted",
        ok: "border-ok/25 bg-ok/12 text-ok",
        warn: "border-warn/25 bg-warn/12 text-warn",
        info: "border-info/25 bg-info/12 text-info",
        bad: "border-bad/25 bg-bad/12 text-bad",
      },
    },
    defaultVariants: { variant: "default" },
  }
)

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"
  return (
    <Comp
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
