"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react";

import { ListingCardPeekImage } from "@/components/marketplace/listing-card-peek-image";
import { ListingSpecBadgeList } from "@/components/marketplace/listing-spec-badge";
import { useReducedMotion } from "@/components/marketplace/spatial/use-reduced-motion";
import { useCursorLightFieldRef } from "@/components/marketplace/spatial/use-cursor-light-field";
import { buildListRowPrimarySpecs } from "@/lib/marketplace/list-row-specs";
import type { PublicListingSummary } from "@/lib/marketplace/queries";
import {
  navigateWithListingMorph,
  storeListingMorph,
} from "@/lib/marketplace/spatial/listing-morph";
import {
  formatPropertyPrice,
  PROPERTY_TYPE_LABELS,
  TRANSACTION_LABELS,
  type PropertyType,
  type TransactionType,
} from "@/lib/properties/domain";
import { BedDouble, Bath, Maximize2, Layers, Heart, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const CARD_ICONS: Record<string, LucideIcon> = {
  bedrooms: BedDouble,
  size: Maximize2,
  bathrooms: Bath,
  floor: Layers,
};

const PROX_PAD = 48;

function proximityStrength(node: HTMLElement, clientX: number, clientY: number, pad: number) {
  const rect = node.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const dx = Math.max(Math.abs(clientX - cx) - rect.width / 2, 0);
  const dy = Math.max(Math.abs(clientY - cy) - rect.height / 2, 0);
  const edgeDist = Math.hypot(dx, dy);
  const t = 1 - Math.min(edgeDist / pad, 1);
  return t * t;
}

export function PropertyCard3D({
  item,
  layout = "default",
}: {
  item: PublicListingSummary;
  layout?: "default" | "feature";
}) {
  const reduced = useReducedMotion();
  const router = useRouter();
  const auraRef = useRef<HTMLDivElement>(null);
  const shellRef = useRef<HTMLAnchorElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  useCursorLightFieldRef(auraRef);
  const [parallax, setParallax] = useState({
    x: 0,
    y: 0,
    lift: 0,
    rx: 0,
    ry: 0,
    imgX: 0,
    imgY: 0,
    veilX: 0,
    veilY: 0,
    lightX: 50,
    lightY: 50,
    proximity: 0,
  });

  const price = formatPropertyPrice(item.price, item.currency) ?? "Price on request";
  const location = [item.neighborhood, item.city].filter(Boolean).join(", ") || "Location on request";
  const transaction = TRANSACTION_LABELS[item.transactionType as TransactionType] ?? item.transactionType;
  const propertyType =
    item.propertyType && item.propertyType in PROPERTY_TYPE_LABELS
      ? PROPERTY_TYPE_LABELS[item.propertyType as PropertyType]
      : null;
  const primarySpecs = buildListRowPrimarySpecs(item).slice(0, 3);

  const onPointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (reduced) return;
      const aura = auraRef.current;
      const shell = shellRef.current;
      if (!aura || !shell) return;
      const prox = proximityStrength(aura, event.clientX, event.clientY, PROX_PAD);
      const rect = shell.getBoundingClientRect();
      const inside =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom;
      const hoverStrength = inside ? 1 : prox * 0.75;
      const damp = layout === "feature" ? 1.05 : 0.85;
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      setParallax({
        x: px * 5 * hoverStrength * damp,
        y: py * 4 * hoverStrength * damp,
        lift: hoverStrength,
        rx: -py * 3 * hoverStrength * damp,
        ry: px * 3 * hoverStrength * damp,
        imgX: px * 9 * hoverStrength * damp,
        imgY: py * 7 * hoverStrength * damp,
        veilX: px * 3 * hoverStrength * damp,
        veilY: py * 2.5 * hoverStrength * damp,
        lightX: 50 + px * 16,
        lightY: 50 + py * 12,
        proximity: prox,
      });
    },
    [layout, reduced],
  );

  const onPointerLeave = useCallback(() => {
    setParallax({
      x: 0,
      y: 0,
      lift: 0,
      rx: 0,
      ry: 0,
      imgX: 0,
      imgY: 0,
      veilX: 0,
      veilY: 0,
      lightX: 50,
      lightY: 50,
      proximity: 0,
    });
  }, []);

  const shellLift = parallax.lift * 10 + parallax.proximity * 4;
  const href = `/marketplace/${item.id}`;
  const viewName = `listing-${item.id}`;

  const onNavigate = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
        return;
      }
      storeListingMorph({
        id: item.id,
        imageUrl: item.coverImageUrl,
        price,
        location,
        title: item.title,
      });
      event.preventDefault();
      navigateWithListingMorph(href, () => router.push(href));
    },
    [href, item.coverImageUrl, item.id, item.title, location, price, router],
  );

  const shellStyle = {
    transform: reduced
      ? undefined
      : `perspective(1100px) rotateX(${parallax.rx}deg) rotateY(${parallax.ry}deg) translate3d(${parallax.x}px, ${parallax.y}px, ${shellLift}px)`,
    ["--card-glow-x" as string]: `${parallax.lightX}%`,
    ["--card-glow-y" as string]: `${parallax.lightY}%`,
    ["--card-light" as string]: parallax.lift + parallax.proximity * 0.35,
    ["--card-shadow-x" as string]: `${-parallax.x * 1.2}px`,
    ["--card-shadow-y" as string]: `${12 + parallax.y}px`,
  } as CSSProperties;

  const imageStyle = {
    transform: reduced
      ? undefined
      : `translate3d(${parallax.imgX}px, ${parallax.imgY}px, 12px) scale(${1 + parallax.lift * 0.022 + parallax.proximity * 0.008})`,
    filter: reduced
      ? undefined
      : `brightness(${1 + parallax.lift * 0.025}) contrast(${1 + parallax.lift * 0.02})`,
  } as CSSProperties;

  const veilStyle = {
    transform: reduced
      ? undefined
      : `translate3d(${parallax.veilX}px, ${parallax.veilY}px, 24px)`,
  } as CSSProperties;

  const chipStyle = (z: number) =>
    ({
      transform: reduced
        ? undefined
        : `translate3d(${parallax.x * 0.35}px, ${parallax.y * 0.25}px, ${z}px)`,
    }) as CSSProperties;

  return (
    <div
      ref={auraRef}
      className="property-card-3d-aura"
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      <Link
        ref={shellRef}
        href={href}
        onClick={onNavigate}
        className={cn("property-card-3d group block h-full", layout === "feature" && "property-card-3d--feature")}
        style={shellStyle}
      >
        <div className="property-card-3d__shell liquid-glass liquid-glass-material-architectural liquid-glass-depth-3 liquid-glass--elevated flex h-full flex-col overflow-hidden">
          <div className="liquid-glass__edge" aria-hidden />
          <div className="liquid-glass__specular" aria-hidden />
          <div className="liquid-glass__reflection" aria-hidden />
          <div className="liquid-glass__sheen" aria-hidden />
          <div
            ref={mediaRef}
            className="property-card-3d__media relative aspect-[4/3] overflow-hidden [perspective:900px]"
            style={{ viewTransitionName: viewName } as CSSProperties}
          >
            <div className="property-card-3d__image-layer" style={imageStyle}>
              {item.coverImageUrl ? (
                <ListingCardPeekImage
                  coverUrl={item.coverImageUrl}
                  peekUrl={item.peekImageUrl}
                  title={item.title}
                />
              ) : (
                <div className="flex size-full items-center justify-center bg-muted text-muted-foreground">
                  No photos yet
                </div>
              )}
            </div>
            <div className="property-card-3d__glass-veil" style={veilStyle} aria-hidden />
            <span className="property-card-3d__float-badge" style={chipStyle(36)}>
              {transaction}
            </span>
            <span className="property-card-3d__float-price spatial-type-price" style={chipStyle(42)}>
              {price}
            </span>
            <button
              type="button"
              className="property-card-3d__favorite"
              style={chipStyle(48)}
              aria-label="Save property (coming soon)"
              onClick={(event) => event.preventDefault()}
            >
              <Heart className="size-4" aria-hidden />
            </button>
          </div>

          <div className="property-card-3d__meta relative flex flex-1 flex-col gap-2.5 p-4 sm:p-5">
            <span className="property-card-3d__location-chip spatial-type-location" style={chipStyle(18)}>
              {location}
            </span>
            <h2 className="line-clamp-2 text-[15px] font-semibold leading-snug tracking-[-0.01em] text-foreground">
              {item.title}
            </h2>
            {primarySpecs.length > 0 ? (
              <ListingSpecBadgeList
                items={primarySpecs}
                iconForKey={(key) => CARD_ICONS[key] ?? BedDouble}
              />
            ) : propertyType ? (
              <p className="text-[12px] font-medium text-muted-foreground">{propertyType}</p>
            ) : null}

            <div className="property-card-3d__cta mt-auto opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-100">
              View listing →
            </div>
          </div>
        </div>
      </Link>
    </div>
  );
}
