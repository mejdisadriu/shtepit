"use client";

import { useCursorLightField } from "@/components/marketplace/spatial/use-cursor-light-field";
import { cn } from "@/lib/utils";
import type { ComponentPropsWithoutRef, ElementType, ReactNode } from "react";

type CursorLightFieldProps<T extends ElementType> = {
  children: ReactNode;
  className?: string;
  as?: T;
  padOuter?: number;
  noScale?: boolean;
} & Omit<ComponentPropsWithoutRef<T>, "as" | "className" | "children">;

export function CursorLightField<T extends ElementType = "div">({
  children,
  className = "",
  as,
  padOuter,
  noScale = false,
  ...props
}: CursorLightFieldProps<T>) {
  const Tag = (as ?? "div") as ElementType;
  const attach = useCursorLightField({ padOuter });

  return (
    <Tag
      {...props}
      ref={attach}
      className={cn(noScale && "cursor-light-field--no-scale", className)}
    >
      {children}
    </Tag>
  );
}
