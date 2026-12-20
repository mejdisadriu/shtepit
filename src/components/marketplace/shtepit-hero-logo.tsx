"use client";

import Image from "next/image";
import Link from "next/link";

import { cn } from "@/lib/utils";

const LOGO_ALT = "Shtepit.com — më shumë se vetëm prona";

const HERO_LOGO_SRC = {
  dark: "/shtepit-logo-hero.png",
  light: "/shtepit-logo-hero-on-light.png",
} as const;

/** Hero lockup — full brand mark from `/shtepit-logo-hero.png`. */
export function ShtepitHeroLogo({
  className,
  asLink = false,
  surface = "dark",
}: {
  className?: string;
  asLink?: boolean;
  /** `light` = dark-blue wordmark for pale backgrounds; `dark` = default hero asset. */
  surface?: keyof typeof HERO_LOGO_SRC;
}) {
  const mark = (
    <span className={cn("shtepit-hero-logo-image-wrap", className)}>
      <Image
        src={HERO_LOGO_SRC[surface]}
        alt={LOGO_ALT}
        width={1024}
        height={1024}
        priority
        quality={100}
        unoptimized
        className="shtepit-hero-logo-image"
        sizes="(max-width: 640px) 94vw, min(512px, 32rem)"
      />
    </span>
  );

  if (!asLink) return mark;

  return (
    <Link href="/" className="shtepit-hero-logo-link inline-flex min-w-0 justify-center">
      {mark}
    </Link>
  );
}
