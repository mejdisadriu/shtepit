"use client";

import { useState } from "react";
import Link from "next/link";
import { MapPin } from "lucide-react";

import { LiquidGlassSurface } from "@/components/marketplace/spatial/liquid-glass-surface";
import { formatPropertyPrice } from "@/lib/properties/domain";

export function GlassMapFrame({
  label,
  price,
  currency,
  embedSrc,
  mapsHref,
  coverUrl,
  title,
  propertyId,
}: {
  label: string;
  price: string | null;
  currency: string;
  embedSrc: string;
  mapsHref: string;
  coverUrl?: string | null;
  title?: string;
  propertyId?: string;
}) {
  const [markerHover, setMarkerHover] = useState(false);
  const priceLabel = formatPropertyPrice(price, currency) ?? "View listing";

  return (
    <section id="listing-location" className="scroll-mt-24 space-y-4">
      <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-foreground">Location</h2>
      <p className="text-[14px] text-muted-foreground">{label}</p>
      <LiquidGlassSurface elevated depth={3} className="glass-map relative overflow-hidden p-2">
        <div className="relative overflow-hidden rounded-[calc(var(--radius-xl)-0.5rem)]">
          <iframe
            title={`Map showing ${label}`}
            src={embedSrc}
            className="glass-map__iframe aspect-[16/10] w-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
          <button
            type="button"
            className={`glass-map__marker ${markerHover ? "glass-map__marker--active" : ""}`}
            style={{ left: "50%", top: "46%" }}
            aria-label={`Property at ${label}`}
            onMouseEnter={() => setMarkerHover(true)}
            onMouseLeave={() => setMarkerHover(false)}
            onFocus={() => setMarkerHover(true)}
            onBlur={() => setMarkerHover(false)}
          />
          <div
            className={`glass-map__preview ${markerHover ? "is-visible" : ""}`}
            role="tooltip"
          >
            <LiquidGlassSurface material="architectural" depth={4} className="glass-map__preview-card overflow-hidden p-0">
              {propertyId ? (
                <Link href={`/marketplace/${propertyId}`} className="block">
                  {coverUrl ? (
                    <div className="glass-map__preview-media relative aspect-[16/9] overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={coverUrl} alt={title ?? label} className="size-full object-cover" />
                      <div className="property-card-3d__glass-veil" aria-hidden />
                    </div>
                  ) : null}
                  <div className="space-y-1 p-3">
                    <p className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                      <MapPin className="size-3.5 text-brand" aria-hidden />
                      {label}
                    </p>
                    {title ? (
                      <p className="line-clamp-2 text-[13px] font-semibold leading-snug text-foreground">{title}</p>
                    ) : null}
                    <p className="spatial-type-price font-display text-lg font-semibold tracking-[-0.02em] text-brand">
                      {priceLabel}
                    </p>
                  </div>
                </Link>
              ) : (
                <>
                  {coverUrl ? (
                    <div className="glass-map__preview-media relative aspect-[16/9] overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={coverUrl} alt={title ?? label} className="size-full object-cover" />
                      <div className="property-card-3d__glass-veil" aria-hidden />
                    </div>
                  ) : null}
                  <div className="space-y-1 p-3">
                    <p className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                      <MapPin className="size-3.5 text-brand" aria-hidden />
                      {label}
                    </p>
                    {title ? (
                      <p className="line-clamp-2 text-[13px] font-semibold leading-snug text-foreground">{title}</p>
                    ) : null}
                    <p className="spatial-type-price font-display text-lg font-semibold tracking-[-0.02em] text-brand">
                      {priceLabel}
                    </p>
                  </div>
                </>
              )}
            </LiquidGlassSurface>
          </div>
        </div>
      </LiquidGlassSurface>
      <a
        href={mapsHref}
        target="_blank"
        rel="noopener noreferrer"
        className="magnetic-control inline-flex text-[13px] font-medium text-brand hover:underline"
      >
        Open in OpenStreetMap
      </a>
    </section>
  );
}
