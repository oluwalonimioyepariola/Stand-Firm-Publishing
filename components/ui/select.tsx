import * as React from "react"
import { ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"

/**
 * Native select, styled. Keeps mobile pickers native (better UX on phones)
 * and avoids shipping a popper for simple choices.
 */
function Select({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <div className="relative">
      <select
        data-slot="select"
        className={cn(
          "h-11 w-full appearance-none rounded-md border border-line-strong bg-white/[0.03] pr-10 pl-3.5",
          "font-sans text-[0.9375rem] text-fg transition-colors outline-none",
          "hover:border-white/20 focus-visible:border-brass-500 focus-visible:ring-2 focus-visible:ring-brass-500/20",
          "disabled:cursor-not-allowed disabled:opacity-50",
          "[&>option]:bg-ink-800 [&>option]:text-fg",
          className
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-fg-subtle" />
    </div>
  )
}

export { Select }
