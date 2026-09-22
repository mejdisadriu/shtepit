"use client";

import * as PopoverPrimitive from "@radix-ui/react-popover";
import { Bell } from "lucide-react";

/**
 * Notification centre.
 *
 * The delivery pipeline — events, preferences, and background dispatch —
 * arrives with the phase that produces things worth being notified about.
 * Until then this states that plainly rather than showing an invented list or
 * an unread badge over nothing.
 */
export function NotificationCenter() {
  return (
    <PopoverPrimitive.Root>
      <PopoverPrimitive.Trigger
        className="relative flex size-9 items-center justify-center rounded-[var(--radius-md)] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        aria-label="Notifications"
      >
        <Bell className="size-4" aria-hidden />
      </PopoverPrimitive.Trigger>

      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="end"
          sideOffset={6}
          className="anim-pop z-50 w-80 rounded-[var(--radius-lg)] border border-border bg-surface p-4 shadow-overlay"
        >
          <p className="text-[13px] font-semibold text-foreground">Notifications</p>
          <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
            Notifications are not available yet. They arrive alongside the
            features that generate them — follow-ups, viewings, and deal
            activity.
          </p>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
