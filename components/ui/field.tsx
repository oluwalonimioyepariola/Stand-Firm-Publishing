import * as React from "react"
import { cn } from "@/lib/utils"

/** Vertical stack for label + control + hint/error. */
function Field({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="field" className={cn("flex flex-col gap-2", className)} {...props} />
}

function FieldHint({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="field-hint"
      className={cn("text-xs leading-relaxed text-fg-subtle", className)}
      {...props}
    />
  )
}

function FieldError({ className, children, ...props }: React.ComponentProps<"p">) {
  if (!children) return null
  return (
    <p
      data-slot="field-error"
      role="alert"
      className={cn("text-xs font-medium text-bad", className)}
      {...props}
    >
      {children}
    </p>
  )
}

export { Field, FieldHint, FieldError }
