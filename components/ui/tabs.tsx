"use client"

import * as React from "react"
import { Tabs as Primitive } from "radix-ui"

import { cn } from "@/lib/utils"

const Tabs = Primitive.Root

function TabsList({ className, ...props }: React.ComponentProps<typeof Primitive.List>) {
  return (
    <Primitive.List
      className={cn("inline-flex items-center gap-1 border-b border-line", className)}
      {...props}
    />
  )
}

function TabsTrigger({ className, ...props }: React.ComponentProps<typeof Primitive.Trigger>) {
  return (
    <Primitive.Trigger
      className={cn(
        "focus-brass relative -mb-px cursor-pointer border-b-2 border-transparent px-3.5 pb-2.5 text-sm font-medium text-fg-subtle transition-colors",
        "hover:text-fg data-[state=active]:border-brass-400 data-[state=active]:text-fg",
        className
      )}
      {...props}
    />
  )
}

function TabsContent({ className, ...props }: React.ComponentProps<typeof Primitive.Content>) {
  return <Primitive.Content className={cn("mt-6 outline-none", className)} {...props} />
}

export { Tabs, TabsList, TabsTrigger, TabsContent }
