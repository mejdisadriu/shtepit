"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";

import { useAppLocale } from "@/components/marketplace/marketplace-locale-provider";
import { cn } from "@/lib/utils";

export function AgencyIosBackBar({
  href,
  label,
  className,
}: {
  href: string;
  label?: string;
  className?: string;
}) {
  const { app: t } = useAppLocale();
  const text = label ?? t.shell.back;

  return (
    <Link href={href} className={cn("agency-ios-back", className)}>
      <ChevronLeft aria-hidden />
      <span>{text}</span>
    </Link>
  );
}
