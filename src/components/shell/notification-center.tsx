"use client";

import * as PopoverPrimitive from "@radix-ui/react-popover";
import { Bell } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { cn } from "@/lib/utils";

type NotificationPayload = {
  items: {
    id: string;
    type: string;
    title: string;
    body: string;
    href: string | null;
    createdAt: string;
    readAt: string | null;
  }[];
  unreadCount: number;
};

export function NotificationCenter({
  orgSlug,
  initialUnreadCount = 0,
  triggerClassName,
}: {
  orgSlug: string;
  initialUnreadCount?: number;
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<NotificationPayload | null>(null);
  const [error, setError] = useState(false);
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/notifications?orgSlug=${encodeURIComponent(orgSlug)}`, {
        credentials: "same-origin",
      });
      if (!res.ok) {
        setError(true);
        return;
      }
      const payload = (await res.json()) as NotificationPayload;
      setData(payload);
      setUnreadCount(payload.unreadCount);
      setError(false);
    } catch {
      setError(true);
    }
  }, [orgSlug]);

  useEffect(() => {
    const id = window.setInterval(() => {
      void load();
    }, 30_000);
    return () => window.clearInterval(id);
  }, [load]);

  const unread = data?.unreadCount ?? unreadCount;

  return (
    <PopoverPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) void load();
      }}
    >
      <PopoverPrimitive.Trigger
        className={cn(
          "relative flex size-9 items-center justify-center rounded-[var(--radius-md)] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
          triggerClassName,
        )}
        aria-label="Notifications"
      >
        <Bell className="size-4" aria-hidden />
        {unread > 0 ? (
          <span className="absolute top-1.5 right-1.5 flex size-4 items-center justify-center rounded-full bg-brand text-[10px] font-semibold text-brand-foreground">
            {unread > 9 ? "9+" : unread}
          </span>
        ) : null}
      </PopoverPrimitive.Trigger>

      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="end"
          sideOffset={6}
          className="anim-pop z-50 w-80 rounded-[var(--radius-lg)] border border-border bg-surface p-0 shadow-overlay"
        >
          <div className="border-b border-border px-4 py-3">
            <p className="text-[13px] font-semibold text-foreground">Notifications</p>
          </div>
          <div className="max-h-80 overflow-y-auto p-2">
            {error ? (
              <p className="px-2 py-3 text-[13px] text-muted-foreground">Could not load notifications.</p>
            ) : !data || data.items.length === 0 ? (
              <p className="px-2 py-3 text-[13px] text-muted-foreground">No notifications yet.</p>
            ) : (
              <ul className="space-y-1">
                {data.items.map((item) => {
                  const inner = (
                    <>
                      <p className="text-[13px] font-medium text-foreground">{item.title}</p>
                      <p className="mt-0.5 text-[12px] leading-snug text-muted-foreground">{item.body}</p>
                    </>
                  );
                  return (
                    <li key={item.id}>
                      {item.href ? (
                        <Link
                          href={item.href}
                          className="block rounded-[var(--radius-md)] px-2 py-2 hover:bg-muted"
                          onClick={() => setOpen(false)}
                        >
                          {inner}
                        </Link>
                      ) : (
                        <div className="rounded-[var(--radius-md)] px-2 py-2">{inner}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
