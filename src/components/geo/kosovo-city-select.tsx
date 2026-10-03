"use client";

import {
  resolveKosovoCity,
  sortedKosovoCitiesForPicker,
  type KosovoCity,
} from "@/lib/geo/kosovo-cities";
import { cn } from "@/lib/utils";
import type { ChangeEventHandler } from "react";

const defaultSelectClass =
  "h-10 w-full rounded-[var(--radius-md)] border border-border bg-background px-3 text-sm font-medium text-foreground";

export function KosovoCitySelect({
  id,
  name = "city",
  defaultValue,
  required,
  className,
  placeholder = "Choose city",
  anyOptionLabel,
  onChange,
}: {
  id?: string;
  name?: string;
  defaultValue?: string | null;
  required?: boolean;
  className?: string;
  /** Shown when no city is selected (property forms). */
  placeholder?: string;
  /** When set, adds an empty option with this label (marketplace filters). */
  anyOptionLabel?: string;
  onChange?: ChangeEventHandler<HTMLSelectElement>;
}) {
  const cities = sortedKosovoCitiesForPicker();
  const canonical = defaultValue ? resolveKosovoCity(defaultValue) : undefined;
  const resolved =
    canonical && cities.includes(canonical) ? canonical : isCanonicalInList(defaultValue, cities);

  return (
    <select
      id={id}
      name={name}
      required={required}
      defaultValue={resolved ?? ""}
      className={cn(defaultSelectClass, className)}
      onChange={onChange}
    >
      {anyOptionLabel ? (
        <option value="">{anyOptionLabel}</option>
      ) : (
        <option value="">{placeholder}</option>
      )}
      {cities.map((city) => (
        <option key={city} value={city}>
          {city}
        </option>
      ))}
    </select>
  );
}

function isCanonicalInList(value: string | null | undefined, cities: KosovoCity[]): string {
  if (!value?.trim()) return "";
  if (cities.includes(value as KosovoCity)) return value;
  return "";
}
