import Link from "next/link";

export function ShtepitWordmark({
  compact = false,
  asLink = true,
}: {
  compact?: boolean;
  asLink?: boolean;
}) {
  const inner = (
    <span className="inline-flex min-w-0 items-center gap-2">
      <span
        className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand text-brand-foreground"
        aria-hidden
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="text-current">
          <path
            d="M4 11 12 4l8 7v9H4v-9Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M9 20v-5h6v5" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
        </svg>
      </span>
      <span className={`flex min-w-0 flex-col ${compact ? "gap-0" : "gap-0.5"}`}>
        <span className="truncate text-[17px] font-semibold leading-none tracking-[-0.03em]">
          <span className="text-brand">Shtepit</span>
          <span className="text-foreground">.com</span>
        </span>
        {!compact ? (
          <span className="hidden text-[11px] text-muted-foreground sm:block">Homes across Kosovo</span>
        ) : null}
      </span>
    </span>
  );

  if (!asLink) return inner;

  return (
    <Link href="/marketplace" className="group min-w-0">
      {inner}
    </Link>
  );
}
