"use client";

import { Command } from "cmdk";
import { Moon, Search, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/misc";
import { NAV_GROUPS, hrefFor } from "@/lib/config/navigation";

/**
 * Command palette.
 *
 * Navigation and appearance today. It is built as a registry over the same
 * navigation model the sidebar uses, so future modules appear here the moment
 * they become available — and, until then, appear as explicitly unavailable
 * rather than as commands that quietly do nothing.
 */
export function CommandPalette({
  open,
  onOpenChange,
  orgSlug,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orgSlug: string;
}) {
  const router = useRouter();
  const { setTheme } = useTheme();

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        onOpenChange(!open);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  function run(action: () => void) {
    onOpenChange(false);
    action();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showClose={false}
        className="top-[18%] max-w-xl translate-y-0 overflow-hidden p-0"
        aria-describedby={undefined}
      >
        <DialogTitle className="sr-only">Command palette</DialogTitle>

        <Command
          loop
          className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:tracking-[0.1em] [&_[cmdk-group-heading]]:text-muted-foreground [&_[cmdk-group-heading]]:uppercase"
        >
          <div className="flex items-center gap-2.5 border-b border-border px-4">
            <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            <Command.Input
              placeholder="Search or jump to…"
              className="h-12 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/70"
            />
            <Kbd>Esc</Kbd>
          </div>

          <Command.List className="max-h-[22rem] overflow-y-auto p-1.5">
            <Command.Empty className="px-3 py-8 text-center text-[13px] text-muted-foreground">
              No matches.
            </Command.Empty>

            {NAV_GROUPS.map((group) => (
              <Command.Group key={group.key} heading={group.label}>
                {group.items.map((item) => {
                  const href = hrefFor(orgSlug, item);
                  const Icon = item.icon;

                  return (
                    <Command.Item
                      key={item.key}
                      value={`${item.label} ${item.description}`}
                      disabled={!href}
                      onSelect={
                        href ? () => run(() => router.push(href)) : undefined
                      }
                      className="flex items-center gap-2.5 rounded-[var(--radius-sm)] px-2.5 py-2 text-[13px] data-[disabled=true]:opacity-45 data-[selected=true]:bg-muted"
                    >
                      <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-foreground">
                          {item.label}
                        </span>
                        <span className="block truncate text-[11px] text-muted-foreground">
                          {item.description}
                        </span>
                      </span>
                      {!href ? (
                        <span className="shrink-0 text-[10px] text-muted-foreground">
                          Not available yet
                        </span>
                      ) : null}
                    </Command.Item>
                  );
                })}
              </Command.Group>
            ))}

            <Command.Group heading="Appearance">
              <Command.Item
                value="Light theme"
                onSelect={() => run(() => setTheme("light"))}
                className="flex items-center gap-2.5 rounded-[var(--radius-sm)] px-2.5 py-2 text-[13px] data-[selected=true]:bg-muted"
              >
                <Sun className="size-4 text-muted-foreground" aria-hidden />
                Switch to light theme
              </Command.Item>
              <Command.Item
                value="Dark theme"
                onSelect={() => run(() => setTheme("dark"))}
                className="flex items-center gap-2.5 rounded-[var(--radius-sm)] px-2.5 py-2 text-[13px] data-[selected=true]:bg-muted"
              >
                <Moon className="size-4 text-muted-foreground" aria-hidden />
                Switch to dark theme
              </Command.Item>
            </Command.Group>
          </Command.List>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
