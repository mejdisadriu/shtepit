import type * as React from "react";

import { cn } from "@/lib/utils";

export function Input({
  className,
  type = "text",
  ...props
}: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      className={cn(
        "ui-input h-9.5 w-full rounded-[var(--radius-md)] border border-border bg-input px-3 text-sm text-foreground shadow-subtle transition-colors",
        "placeholder:text-muted-foreground/70",
        "hover:border-border-strong",
        "disabled:cursor-not-allowed disabled:opacity-60",
        "aria-invalid:border-danger aria-invalid:outline-danger",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({
  className,
  ...props
}: React.ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "ui-textarea min-h-24 w-full rounded-[var(--radius-md)] border border-border bg-input px-3 py-2 text-sm text-foreground shadow-subtle transition-colors",
        "placeholder:text-muted-foreground/70",
        "hover:border-border-strong",
        "disabled:cursor-not-allowed disabled:opacity-60",
        "aria-invalid:border-danger",
        className,
      )}
      {...props}
    />
  );
}
