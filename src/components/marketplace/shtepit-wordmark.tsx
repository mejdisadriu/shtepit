import Image from "next/image";
import Link from "next/link";

import { cn } from "@/lib/utils";

const LOGO_ALT = "Shtepit.com — më shumë se vetëm prona";

export function ShtepitWordmark({
  variant = "header",
  asLink = true,
}: {
  /** @deprecated use variant */
  compact?: boolean;
  variant?: "header" | "splash" | "hero" | "compact";
  asLink?: boolean;
}) {
  if (variant === "hero") {
    const sharp = (
      <span className="shtepit-hero-wordmark-sharp">
        <Image
          src="/shtepit-logo-hero.png"
          alt={LOGO_ALT}
          width={1024}
          height={1024}
          priority
          quality={100}
          unoptimized
          className="shtepit-hero-wordmark-img"
          sizes="(max-width: 640px) 88vw, 420px"
        />
      </span>
    );
    if (!asLink) return sharp;
    return (
      <Link href="/marketplace" className="inline-flex min-w-0">
        {sharp}
      </Link>
    );
  }

  const sizeClass =
    variant === "splash"
      ? "h-[min(22vw,7.5rem)] w-auto max-w-[min(88vw,26rem)] sm:h-28 sm:max-w-[28rem]"
      : variant === "compact"
        ? "h-8 w-auto max-w-[10rem] sm:h-9 sm:max-w-[11rem]"
        : "h-10 w-auto max-w-[12.5rem] sm:h-12 sm:max-w-[14.5rem]";

  const inner = (
    <span className="shtepit-logo-live inline-flex min-w-0 items-center">
      <span className="shtepit-logo-live__glow" aria-hidden />
      <Image
        src="/shtepit-logo.png"
        alt={LOGO_ALT}
        width={512}
        height={337}
        priority={variant === "splash"}
        className={`relative z-[1] ${sizeClass}`}
        sizes={
          variant === "splash"
            ? "(max-width: 640px) 320px, 448px"
            : "(max-width: 640px) 200px, 232px"
        }
      />
      <span className="shtepit-logo-live__shine" aria-hidden />
    </span>
  );

  if (!asLink) return inner;

  return (
    <Link href="/marketplace" className="group min-w-0 shrink-0">
      {inner}
    </Link>
  );
}
