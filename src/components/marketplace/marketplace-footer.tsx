"use client";

export function MarketplaceCopyright() {
  return (
    <p suppressHydrationWarning className="text-[13px] text-muted-foreground">
      © {new Date().getFullYear()} Shtëpit
    </p>
  );
}
