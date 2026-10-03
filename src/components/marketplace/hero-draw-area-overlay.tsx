"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useRouter } from "next/navigation";
import {
  MapContainer,
  Marker,
  Polygon,
  Polyline,
  Popup,
  TileLayer,
  ZoomControl,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import { Eraser, Hand, PenLine } from "lucide-react";

import "leaflet/dist/leaflet.css";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useMarketplaceLocale } from "@/components/marketplace/marketplace-locale-provider";
import {
  formatListingDisplayTitle,
  formatListingLocationLine,
} from "@/lib/marketplace/listing-presentation";
import type { PublicListingMapItem, PublicMapListingsResult } from "@/lib/marketplace/queries";
import {
  closePolygonRing,
  encodeDrawAreaParam,
  simplifyDrawAreaPoints,
  type GeoPoint,
} from "@/lib/marketplace/draw-area-polygon";
import { marketplaceDrawAreaBrowseHref, mergeHeroFormIntoListQuery } from "@/lib/marketplace/map-browse-nav";
import { formatPropertyPrice } from "@/lib/properties/domain";
import { marketplaceQueryString, type MarketplaceListQuery } from "@/lib/validation/marketplace";
import { cn } from "@/lib/utils";

const KOSOVO_CENTER: [number, number] = [42.6629, 21.1655];
const DEFAULT_ZOOM = 8;

type MapTool = "pan" | "draw";

function pinIcon(transactionType: string) {
  const tone =
    transactionType === "sale"
      ? "buy"
      : transactionType === "rent"
        ? "rent"
        : transactionType === "auction"
          ? "auction"
          : "rent";
  return L.divIcon({
    className: "shtepit-map-pin-wrap",
    html: `<span class="shtepit-map-pin shtepit-map-pin--${tone}"></span>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
}

function MapThemeTileLayer() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const root = document.querySelector(".marketplace-theme");
    const sync = () => {
      const next = root?.classList.contains("dark") ?? false;
      queueMicrotask(() => setDark(next));
    };
    sync();
    const observer = new MutationObserver(sync);
    if (root) observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  if (dark) {
    return (
      <TileLayer
        attribution='&copy; OSM &copy; CARTO'
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
      />
    );
  }

  return (
    <TileLayer
      attribution='&copy; OpenStreetMap'
      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
    />
  );
}

function MapInteractionMode({ tool }: { tool: MapTool }) {
  const map = useMap();

  useEffect(() => {
    if (tool === "draw") {
      map.dragging.disable();
      map.getContainer().style.cursor = "crosshair";
    } else {
      map.dragging.enable();
      map.getContainer().style.cursor = "grab";
    }
  }, [map, tool]);

  return null;
}

function FreehandPolygonDrawHandler({
  active,
  onStroke,
  onComplete,
}: {
  active: boolean;
  onStroke: (points: GeoPoint[]) => void;
  onComplete: (points: GeoPoint[]) => void;
}) {
  const map = useMap();
  const pointsRef = useRef<L.LatLng[]>([]);
  const drawingRef = useRef(false);

  useEffect(() => {
    if (!active) {
      pointsRef.current = [];
      drawingRef.current = false;
      onStroke([]);
    }
  }, [active, onStroke]);

  const appendPoint = useCallback(
    (latlng: L.LatLng) => {
      const pts = pointsRef.current;
      const last = pts[pts.length - 1];
      if (last && last.distanceTo(latlng) < 12) return;
      pts.push(latlng);
      onStroke(pts.map((p) => ({ lat: p.lat, lng: p.lng })));
    },
    [onStroke],
  );

  const finishStroke = useCallback(() => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const raw = pointsRef.current.map((p) => ({ lat: p.lat, lng: p.lng }));
    pointsRef.current = [];
    if (raw.length < 3) {
      onStroke([]);
      return;
    }
    const simplified = simplifyDrawAreaPoints(raw);
    onComplete(closePolygonRing(simplified));
  }, [onComplete, onStroke]);

  useMapEvents({
    mousedown(e) {
      if (!active) return;
      L.DomEvent.stopPropagation(e.originalEvent);
      drawingRef.current = true;
      pointsRef.current = [e.latlng];
      onStroke([{ lat: e.latlng.lat, lng: e.latlng.lng }]);
    },
    mousemove(e) {
      if (!active || !drawingRef.current) return;
      appendPoint(e.latlng);
    },
    mouseup(e) {
      if (!active || !drawingRef.current) return;
      L.DomEvent.stopPropagation(e.originalEvent);
      appendPoint(e.latlng);
      finishStroke();
    },
  });

  useEffect(() => {
    if (!active) return;

    const onTouchStart = (e: L.LeafletEvent) => {
      const te = e as L.LeafletMouseEvent;
      drawingRef.current = true;
      pointsRef.current = [te.latlng];
      onStroke([{ lat: te.latlng.lat, lng: te.latlng.lng }]);
    };
    const onTouchMove = (e: L.LeafletEvent) => {
      const te = e as L.LeafletMouseEvent;
      if (!drawingRef.current) return;
      appendPoint(te.latlng);
    };
    const onTouchEnd = () => {
      finishStroke();
    };

    map.on("touchstart", onTouchStart);
    map.on("touchmove", onTouchMove);
    map.on("touchend", onTouchEnd);
    return () => {
      map.off("touchstart", onTouchStart);
      map.off("touchmove", onTouchMove);
      map.off("touchend", onTouchEnd);
    };
  }, [active, appendPoint, finishStroke, map, onStroke]);

  return null;
}

function DrawAreaListingPopup({ item }: { item: PublicListingMapItem }) {
  const { t } = useMarketplaceLocale();
  const title = formatListingDisplayTitle(item);
  const location = formatListingLocationLine(item);
  const price = formatPropertyPrice(item.price, item.currency);

  return (
    <div className="shtepit-map-popup min-w-[180px] max-w-[220px]">
      {price ? <p className="text-[14px] font-bold tabular-nums text-foreground">{price}</p> : null}
      <p className="text-[12px] font-semibold leading-snug text-foreground">{title}</p>
      <p className="mt-0.5 text-[11px] text-muted-foreground">{location}</p>
      <a
        href={`/listing/${item.id}`}
        className="mt-2 inline-flex text-[12px] font-semibold text-brand hover:underline"
      >
        {t.listing.viewProperty}
      </a>
    </div>
  );
}

function polygonForEncode(ring: GeoPoint[]): GeoPoint[] {
  if (ring.length < 2) return ring;
  const first = ring[0]!;
  const last = ring[ring.length - 1]!;
  if (first.lat === last.lat && first.lng === last.lng) {
    return ring.slice(0, -1);
  }
  return ring;
}

export function HeroDrawAreaOverlay({
  open,
  onOpenChange,
  query,
  heroFormRef,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  query: MarketplaceListQuery;
  heroFormRef: RefObject<HTMLFormElement | null>;
}) {
  const router = useRouter();
  const { t } = useMarketplaceLocale();
  const [tool, setTool] = useState<MapTool>("pan");
  const [stroke, setStroke] = useState<GeoPoint[]>([]);
  const [polygon, setPolygon] = useState<GeoPoint[] | null>(null);
  const [listings, setListings] = useState<PublicListingMapItem[]>([]);
  const [listingsLoading, setListingsLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    queueMicrotask(() => {
      setTool("pan");
      setStroke([]);
      setPolygon(null);
      setListings([]);
      setListingsLoading(false);
    });
  }, [open]);

  const previewLine = useMemo(() => stroke.map((p) => [p.lat, p.lng] as [number, number]), [stroke]);
  const polygonPositions = useMemo(
    () => (polygon ? polygon.map((p) => [p.lat, p.lng] as [number, number]) : []),
    [polygon],
  );

  useEffect(() => {
    if (!polygon || polygon.length < 3) {
      queueMicrotask(() => setListings([]));
      return;
    }

    let cancelled = false;
    const form = heroFormRef.current;
    const merged = form ? mergeHeroFormIntoListQuery(query, form) : query;
    const qs = marketplaceQueryString({
      ...merged,
      view: "map",
      page: 1,
      drawArea: encodeDrawAreaParam(polygonForEncode(polygon)),
    });

    queueMicrotask(() => setListingsLoading(true));

    void (async () => {
      try {
        const res = await fetch(`/api/marketplace/listings/map${qs}`);
        if (cancelled) return;
        if (!res.ok) throw new Error("fetch_failed");
        const json = (await res.json()) as PublicMapListingsResult;
        if (!cancelled) setListings(json.items);
      } catch {
        if (!cancelled) setListings([]);
      } finally {
        if (!cancelled) setListingsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [heroFormRef, polygon, query]);

  const applyArea = () => {
    if (!polygon || polygon.length < 3) return;
    const form = heroFormRef.current;
    const merged = form ? mergeHeroFormIntoListQuery(query, form) : query;
    onOpenChange(false);
    router.push(
      marketplaceDrawAreaBrowseHref(merged, polygonForEncode(polygon)),
      { scroll: false },
    );
    document.getElementById("listings")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const drawActive = tool === "draw" && !polygon;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showClose
        className="flex max-h-[min(92vh,720px)] w-[min(92vw,720px)] max-w-none flex-col gap-0 overflow-hidden p-0"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle className="flex items-center gap-2 text-base">
            <PenLine className="size-4 text-brand" aria-hidden />
            {t.hero.drawOverlayTitle}
          </DialogTitle>
          <DialogDescription className="text-[13px]">{t.hero.drawOverlayHint}</DialogDescription>
        </DialogHeader>

        <DialogBody className="flex min-h-0 flex-1 flex-col gap-3 px-4 pb-4 pt-3">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant={tool === "pan" ? "primary" : "secondary"}
              onClick={() => setTool("pan")}
            >
              <Hand className="size-4" aria-hidden />
              {t.hero.drawOverlayPan}
            </Button>
            <Button
              type="button"
              size="sm"
              variant={tool === "draw" ? "primary" : "secondary"}
              disabled={Boolean(polygon)}
              onClick={() => {
                setTool("draw");
                setStroke([]);
              }}
            >
              <PenLine className="size-4" aria-hidden />
              {t.hero.drawOverlayDraw}
            </Button>
          </div>

          <div className="relative aspect-square w-full min-h-0 overflow-hidden rounded-xl border border-border shadow-subtle">
            <MapContainer
              center={KOSOVO_CENTER}
              zoom={DEFAULT_ZOOM}
              className="h-full w-full"
              scrollWheelZoom
              doubleClickZoom
              touchZoom
              boxZoom
              zoomControl={false}
            >
              <ZoomControl position="topright" />
              <MapThemeTileLayer />
              <MapInteractionMode tool={drawActive ? "draw" : "pan"} />
              <FreehandPolygonDrawHandler
                active={drawActive}
                onStroke={setStroke}
                onComplete={(pts) => {
                  setStroke([]);
                  setPolygon(pts.length >= 3 ? pts : null);
                  setTool("pan");
                }}
              />
              {previewLine.length >= 2 ? (
                <Polyline
                  positions={previewLine}
                  pathOptions={{ color: "var(--brand)", weight: 3, opacity: 0.85 }}
                />
              ) : null}
              {polygonPositions.length >= 3 ? (
                <Polygon
                  positions={polygonPositions}
                  pathOptions={{
                    color: "var(--brand)",
                    fillColor: "var(--brand)",
                    fillOpacity: 0.16,
                    weight: 2.5,
                  }}
                />
              ) : null}
              {listings.map((item) => (
                <Marker
                  key={item.id}
                  position={[item.latitude, item.longitude]}
                  icon={pinIcon(item.transactionType)}
                >
                  <Popup className="shtepit-map-popup-root" closeButton minWidth={200}>
                    <DrawAreaListingPopup item={item} />
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>

          <p className={cn("text-[12px] text-muted-foreground", listingsLoading && "animate-pulse")}>
            {polygon && listingsLoading
              ? t.browse.mapUpdating
              : polygon
                ? t.hero.drawOverlayListingsCount.replace("{count}", String(listings.length))
                : t.hero.drawOverlayHelp}
          </p>
        </DialogBody>

        <DialogFooter className="gap-2 sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setPolygon(null);
              setStroke([]);
              setListings([]);
              setTool("pan");
            }}
          >
            <Eraser className="size-4" aria-hidden />
            {t.hero.drawOverlayClear}
          </Button>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => onOpenChange(false)}>
              {t.hero.drawOverlayCancel}
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={!polygon || polygon.length < 3}
              onClick={applyArea}
            >
              {t.hero.drawOverlayApply}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
