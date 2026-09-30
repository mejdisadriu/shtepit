import type { ReactNode } from "react";

/** Shared auth screen title block — calm, product-grade spacing. */
export function AuthPageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-foreground">
        {title}
      </h1>
      {description ? (
        <p className="text-[14px] leading-relaxed text-muted-foreground">{description}</p>
      ) : null}
      {children}
    </div>
  );
}
