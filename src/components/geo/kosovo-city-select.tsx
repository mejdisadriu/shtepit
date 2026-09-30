"use client";

import { sortedKosovoCitiesForPicker, type KosovoCity } from "@/lib/geo/kosovo-cities";
import { cn } from "@/lib/utils";

const selectClass =
  "h-10 w-full rounded-[var(--radius-md)] border border-border bg-background px-3 text-sm font-medium text-foreground";

export function KosovoCitySelect({
  id,
  name = "city",
  defaultValue,
  required,
  className,
  placeholder = "Choose city",
}: {
  id?: string;
  name?: string;
  defaultValue?: string | null;
  required?: boolean;
  className?: string;
  placeholder?: string;
}) {
  const cities = sortedKosovoCitiesForPicker();
  const resolved =
    defaultValue && cities.includes(defaultValue as KosovoCity) ? defaultValue : "";

  return (
    <select
      id={id}
      name={name}
      required={required}
      defaultValue={resolved}
      className={cn(selectClass, className)}
    >
      <option value="">{placeholder}</option>
      {cities.map((city) => (
        <option key={city} value={city}>
          {city}
        </option>
      ))}
    </select>
  );
}
