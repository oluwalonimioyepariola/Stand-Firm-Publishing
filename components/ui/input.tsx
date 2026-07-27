import * as React from "react"
import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "flex h-11 w-full min-w-0 rounded-md border border-line-strong bg-white/[0.03] px-3.5 py-2",
        "font-sans text-[0.9375rem] text-fg transition-colors duration-150 outline-none",
        "placeholder:text-fg-subtle",
        "hover:border-white/20",
        "focus-visible:border-brass-500 focus-visible:bg-brass-400/[0.04] focus-visible:ring-2 focus-visible:ring-brass-500/20",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "aria-invalid:border-bad/60 aria-invalid:ring-2 aria-invalid:ring-bad/15",
        "file:mr-3 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-brass-300",
        className
      )}
      {...props}
    />
  )
}

export { Input }
