import Image from "next/image";
import Link from "next/link";

const LOGO_ALT = "Shtepit.com — më shumë se vetëm prona";

export function ShtepitWordmark({
  compact = false,
  asLink = true,
}: {
  compact?: boolean;
  asLink?: boolean;
}) {
  const inner = (
    <span className="inline-flex min-w-0 items-center">
      <Image
        src="/shtepit-logo.png"
        alt={LOGO_ALT}
        width={512}
        height={337}
        className={compact ? "h-7 w-auto max-w-[9.5rem]" : "h-8 w-auto max-w-[10.5rem] sm:h-9 sm:max-w-[11.5rem]"}
        sizes="(max-width: 640px) 168px, 184px"
      />
    </span>
  );

  if (!asLink) return inner;

  return (
    <Link href="/marketplace" className="group min-w-0 shrink-0">
      {inner}
    </Link>
  );
}
