"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Building2,
  Car,
  ChevronDown,
  Home,
  LandPlot,
  LayoutGrid,
  Store,
  TreePine,
} from "lucide-react";

import type { PropertyType } from "@/lib/crm/domain";
import { cn } from "@/lib/utils";

type PickerOption = {
  value: PropertyType | "";
  label: string;
  icon: LucideIcon;
};

const OPTIONS: PickerOption[] = [
  { value: "", label: "Any type", icon: LayoutGrid },
  { value: "apartment", label: "Apartment", icon: Building2 },
  { value: "house", label: "House", icon: Home },
  { value: "villa", label: "Villa", icon: Home },
  { value: "studio", label: "Studio", icon: LayoutGrid },
  { value: "office", label: "Office", icon: Building2 },
  { value: "retail", label: "Commercial", icon: Store },
  { value: "land", label: "Land", icon: LandPlot },
  { value: "warehouse", label: "Garage", icon: Car },
  { value: "penthouse", label: "Other", icon: TreePine },
];

export function HeroPropertyTypePicker({
  defaultValue = "",
  onOpenChange,
  variant = "default",
}: {
  defaultValue?: string;
  onOpenChange?: (open: boolean) => void;
  variant?: "default" | "dock" | "inline" | "glass";
}) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const resolvedInitial = ((): PropertyType | "" => {
    if (!defaultValue) return "";
    return OPTIONS.some((o) => o.value === defaultValue) ? (defaultValue as PropertyType) : "";
  })();
  const [value, setValue] = useState<PropertyType | "">(resolvedInitial);

  const selected = OPTIONS.find((o) => o.value === value) ?? OPTIONS[0];

  useEffect(() => {
    onOpenChange?.(open);
  }, [open, onOpenChange]);

  useEffect(() => {
    const onDoc = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  return (
    <div ref={rootRef} className="relative min-w-0">
      <input type="hidden" name="propertyType" value={value} />
      <button
        type="button"
        className={cn(
          "shtepit-type-trigger flex w-full min-w-0 items-center gap-2 text-left",
          variant === "dock" && "shtepit-type-trigger--dock",
          variant === "inline" && "shtepit-type-trigger--inline",
          variant === "glass" && "shtepit-type-trigger--glass",
        )}
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((v) => !v)}
      >
        <selected.icon
          className={cn(
            "size-[18px] shrink-0",
            variant === "glass" ? "text-[#60a5fa]" : "text-[var(--mode-accent,#ff5a1f)]",
          )}
          aria-hidden
        />
        <span
          className={cn(
            "min-w-0 flex-1 truncate tracking-[-0.01em]",
            variant === "glass"
              ? "text-[0.9375rem] font-bold text-white"
              : "text-[14px] font-medium",
          )}
        >
          {value ? selected.label : "Apartment, house, villa…"}
        </span>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 transition",
            variant === "glass" ? "text-white/45" : "text-muted-foreground",
            open && "rotate-180",
          )}
          aria-hidden
        />
      </button>
      {open ? (
        <div id={listId} role="listbox" className="shtepit-type-panel">
          {OPTIONS.map((option) => {
            const Icon = option.icon;
            const active = option.value === value;
            return (
              <button
                key={option.label}
                type="button"
                role="option"
                aria-selected={active}
                className={cn("shtepit-type-panel__option", active && "is-active")}
                onClick={() => {
                  setValue(option.value);
                  setOpen(false);
                }}
              >
                <Icon className="size-[17px] shrink-0 opacity-80" aria-hidden />
                <span>{option.label}</span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
