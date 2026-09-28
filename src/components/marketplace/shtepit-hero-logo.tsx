"use client";

import Image from "next/image";
import Link from "next/link";

import { cn } from "@/lib/utils";

const LOGO_ALT = "Shtepit.com — më shumë se vetëm prona";

/** Hero lockup — full brand mark from `/shtepit-logo-hero.png`. */
export function ShtepitHeroLogo({
  className,
  asLink = false,
}: {
  className?: string;
  asLink?: boolean;
}) {
  const mark = (
    <span className={cn("shtepit-hero-logo-image-wrap", className)}>
      <Image
        src="/shtepit-logo-hero.png"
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
    <Link href="/marketplace" className="shtepit-hero-logo-link inline-flex min-w-0 justify-center">
      {mark}
    </Link>
  );
}
