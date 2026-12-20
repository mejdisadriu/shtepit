"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Circle,
  MapContainer,
  Marker,
  Polygon,
  Polyline,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import { Crosshair, Eraser, Pencil } from "lucide-react";

import "leaflet/dist/leaflet.css";

import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { useMarketplaceLocale } from "@/components/marketplace/marketplace-locale-provider";
import {
  formatListingDisplayTitle,
  formatListingLocationLine,
} from "@/lib/marketplace/listing-presentation";
import type {
  PublicListingMapItem,
  PublicMapListingsResult,
} from "@/lib/marketplace/queries";
import { formatRadiusLabel } from "@/lib/marketplace/geo-search";
import {
  MARKETPLACE_MAP_DRAW_PARAM,
  MARKETPLACE_MAP_POLYGON_DRAW_PARAM,
} from "@/lib/marketplace/map-browse-nav";
import {
  encodeDrawAreaParam,
  parseDrawAreaParam,
  type GeoPoint,
} from "@/lib/marketplace/draw-area-polygon";
import {
  FreehandPolygonDrawHandler,
  MapDrawInteractionMode,
} from "@/components/marketplace/map-freehand-draw";
import { formatPropertyPrice } from "@/lib/properties/domain";
import {
  marketplaceQueryString,
  type MarketplaceListQuery,
} from "@/lib/validation/marketplace";

const KOSOVO_CENTER: [number, number] = [42.6629, 21.1655];
const DEFAULT_ZOOM = 8;
const NEAR_ME_RADIUS_KM = 2;

export type MapCircle = {
  lat: number;
  lng: number;
  radiusKm: number;
};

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
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>'
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
      />
    );
  }

  return (
    <TileLayer
      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
    />
  );
}

function MapViewportSync({
  items,
  circle,
}: {
  items: PublicListingMapItem[];
  circle: MapCircle | null;
}) {
  const map = useMap();

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        if (circle) {
          const bounds = L.circle([circle.lat, circle.lng], {
            radius: circle.radiusKm * 1000,
          }).getBounds();
          if (bounds.isValid()) {
            map.fitBounds(bounds, { padding: [24, 24] });
          } else {
            map.setView([circle.lat, circle.lng], 12);
          }
          return;
        }
        if (items.length === 0) {
          map.setView(KOSOVO_CENTER, DEFAULT_ZOOM);
          return;
        }
        const bounds = L.latLngBounds(items.map((item) => [item.latitude, item.longitude]));
        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [24, 24] });
        }
      } catch {
        /* map container not ready */
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [circle, items, map]);

  return null;
}

function CircleDrawHandler({
  enabled,
  onPreview,
  onComplete,
}: {
  enabled: boolean;
  onPreview: (circle: MapCircle | null) => void;
  onComplete: (circle: MapCircle) => void;
}) {
  const map = useMap();
  const anchorRef = useRef<L.LatLng | null>(null);
  const draggingRef = useRef(false);

  useEffect(() => {
    if (enabled) {
      map.dragging.disable();
      map.getContainer().style.cursor = "crosshair";
    } else {
      map.dragging.enable();
      map.getContainer().style.cursor = "";
      anchorRef.current = null;
      draggingRef.current = false;
    }
  }, [enabled, map]);

  useMapEvents({
    mousedown(e) {
      if (!enabled) return;
      anchorRef.current = e.latlng;
      draggingRef.current = true;
    },
    mousemove(e) {
      if (!enabled || !draggingRef.current || !anchorRef.current) return;
      const radiusM = anchorRef.current.distanceTo(e.latlng);
      const radiusKm = Math.max(0.05, radiusM / 1000);
      onPreview({
        lat: anchorRef.current.lat,
        lng: anchorRef.current.lng,
        radiusKm,
      });
    },
    mouseup(e) {
      if (!enabled || !draggingRef.current || !anchorRef.current) return;
      draggingRef.current = false;
      const radiusM = anchorRef.current.distanceTo(e.latlng);
      const radiusKm = Math.max(0.05, radiusM / 1000);
      onComplete({
        lat: anchorRef.current.lat,
        lng: anchorRef.current.lng,
        radiusKm,
      });
      anchorRef.current = null;
    },
  });

  useEffect(() => {
    if (!enabled) return;

    const finish = (latlng: L.LatLng) => {
      if (!draggingRef.current || !anchorRef.current) return;
      draggingRef.current = false;
      const radiusM = anchorRef.current.distanceTo(latlng);
      const radiusKm = Math.max(0.05, radiusM / 1000);
      onComplete({
        lat: anchorRef.current.lat,
        lng: anchorRef.current.lng,
        radiusKm,
      });
      anchorRef.current = null;
    };

    const onTouchStart = (e: L.LeafletEvent) => {
      const te = e as L.LeafletMouseEvent;
      anchorRef.current = te.latlng;
      draggingRef.current = true;
    };
    const onTouchMove = (e: L.LeafletEvent) => {
      const te = e as L.LeafletMouseEvent;
      if (!draggingRef.current || !anchorRef.current) return;
      const radiusM = anchorRef.current.distanceTo(te.latlng);
      const radiusKm = Math.max(0.05, radiusM / 1000);
      onPreview({
        lat: anchorRef.current.lat,
        lng: anchorRef.current.lng,
        radiusKm,
      });
    };
    const onTouchEnd = (e: L.LeafletEvent) => {
      const te = e as L.LeafletMouseEvent;
      finish(te.latlng);
    };

    map.on("touchstart", onTouchStart);
    map.on("touchmove", onTouchMove);
    map.on("touchend", onTouchEnd);
    return () => {
      map.off("touchstart", onTouchStart);
      map.off("touchmove", onTouchMove);
      map.off("touchend", onTouchEnd);
    };
  }, [enabled, map, onComplete, onPreview]);

  return null;
}

function ListingMapPopup({ item }: { item: PublicListingMapItem }) {
  const { t } = useMarketplaceLocale();
  const title = formatListingDisplayTitle(item);
  const location = formatListingLocationLine(item);
  const price = formatPropertyPrice(item.price, item.currency);
  const specs = [
    item.bedrooms != null ? `${item.bedrooms} bed` : null,
    item.bathrooms ? `${item.bathrooms} bath` : null,
    item.sizeSqm ? `${item.sizeSqm} m²` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="shtepit-map-popup min-w-[200px] max-w-[240px]">
      {item.coverImageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.coverImageUrl}
          alt=""
          className="mb-2 aspect-[4/3] w-full rounded-md object-cover"
        />
      ) : (
        <div className="mb-2 flex aspect-[4/3] w-full items-center justify-center rounded-md bg-muted text-[11px] text-muted-foreground">
          {t.listing.photosSoon}
        </div>
      )}
      {price ? <p className="text-[15px] font-bold tabular-nums text-foreground">{price}</p> : null}
      <p className="text-[13px] font-semibold leading-snug text-foreground">{title}</p>
      <p className="mt-0.5 text-[11px] font-medium tracking-wide text-muted-foreground">{location}</p>
      {specs ? <p className="mt-1 text-[12px] text-muted-foreground">{specs}</p> : null}
      <Link
        href={`/listing/${item.id}`}
        className="mt-2 inline-flex text-[13px] font-semibold text-brand hover:underline"
      >
        {t.listing.viewProperty}
      </Link>
    </div>
  );
}

export function MarketplaceMapInner({ query }: { query: MarketplaceListQuery }) {
  const router = useRouter();
  const { t } = useMarketplaceLocale();
  const [data, setData] = useState<PublicMapListingsResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [drawingPolygon, setDrawingPolygon] = useState(false);
  const [polygonPreview, setPolygonPreview] = useState<GeoPoint[]>([]);
  const [previewCircle, setPreviewCircle] = useState<MapCircle | null>(null);
  const mapDrawBootstrapped = useRef(false);

  useEffect(() => {
    if (mapDrawBootstrapped.current) return;
    mapDrawBootstrapped.current = true;
    const params = new URLSearchParams(window.location.search);
    const hadCircleDraw = params.get(MARKETPLACE_MAP_DRAW_PARAM) === "1";
    const hadPolygonDraw = params.get(MARKETPLACE_MAP_POLYGON_DRAW_PARAM) === "1";
    if (!hadCircleDraw && !hadPolygonDraw) return;

    if (hadCircleDraw) {
      queueMicrotask(() => setDrawing(true));
      params.delete(MARKETPLACE_MAP_DRAW_PARAM);
    }
    if (hadPolygonDraw) {
      queueMicrotask(() => {
        setDrawingPolygon(true);
        setDrawing(false);
      });
      params.delete(MARKETPLACE_MAP_POLYGON_DRAW_PARAM);
    }
    const rest = params.toString();
    router.replace(`/${rest ? `?${rest}` : ""}#listings`, { scroll: false });
  }, [router]);

  const circleFromQuery = useMemo((): MapCircle | null => {
    if (
      query.centerLat === undefined ||
      query.centerLng === undefined ||
      query.radiusKm === undefined
    ) {
      return null;
    }
    return {
      lat: query.centerLat,
      lng: query.centerLng,
      radiusKm: query.radiusKm,
    };
  }, [query.centerLat, query.centerLng, query.radiusKm]);

  const activeCircle = previewCircle ?? circleFromQuery;

  const polygonFromQuery = useMemo(() => {
    if (!query.drawArea?.trim()) return null;
    return parseDrawAreaParam(query.drawArea);
  }, [query.drawArea]);

  const polygonPositions = useMemo(
    () =>
      polygonFromQuery
        ? polygonFromQuery.map((p) => [p.lat, p.lng] as [number, number])
        : [],
    [polygonFromQuery],
  );

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoading(true);
      setFetchError(null);
      try {
        const qs = marketplaceQueryString({ ...query, view: "map", page: 1 });
        const res = await fetch(`/api/marketplace/listings/map${qs}`);
        if (cancelled) return;
        if (!res.ok) throw new Error("fetch_failed");
        const json = (await res.json()) as PublicMapListingsResult;
        setData(json);
      } catch {
        if (cancelled) return;
        setFetchError(t.browse.mapLoadError);
        setData(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [query, t.browse.mapLoadError]);

  const pushGeoQuery = useCallback(
    (circle: MapCircle | null) => {
      setPreviewCircle(null);
      router.replace(
        `/${marketplaceQueryString({
          ...query,
          view: "map",
          page: 1,
          centerLat: circle?.lat,
          centerLng: circle?.lng,
          radiusKm: circle?.radiusKm,
          drawArea: undefined,
        })}#listings`,
        { scroll: false },
      );
    },
    [query, router],
  );

  const pushPolygonQuery = useCallback(
    (polygon: GeoPoint[] | null) => {
      setPolygonPreview([]);
      router.replace(
        `/${marketplaceQueryString({
          ...query,
          view: "map",
          page: 1,
          drawArea: polygon ? encodeDrawAreaParam(polygon) : undefined,
          centerLat: undefined,
          centerLng: undefined,
          radiusKm: undefined,
        })}#listings`,
        { scroll: false },
      );
    },
    [query, router],
  );

  const clearArea = () => {
    setDrawing(false);
    setDrawingPolygon(false);
    setPreviewCircle(null);
    setPolygonPreview([]);
    pushGeoQuery(null);
    if (query.drawArea) pushPolygonQuery(null);
  };

  const onNearMe = () => {
    setGeoMessage(null);
    if (!navigator.geolocation) {
      setGeoMessage(t.browse.mapGeoUnavailable);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        pushGeoQuery({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          radiusKm: NEAR_ME_RADIUS_KM,
        });
      },
      () => {
        setGeoMessage(t.browse.mapGeoDenied);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  };

  const items = data?.items ?? [];

  return (
    <div className="shtepit-browse-map space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant={drawing ? "primary" : "secondary"}
          size="sm"
          onClick={() => {
            setGeoMessage(null);
            setDrawingPolygon(false);
            setDrawing((v) => !v);
            setPreviewCircle(null);
            setPolygonPreview([]);
          }}
        >
          <Pencil className="size-4" aria-hidden />
          {drawing ? t.browse.mapDrawingHint : t.browse.mapDrawArea}
        </Button>
        <Button
          type="button"
          variant={drawingPolygon ? "primary" : "secondary"}
          size="sm"
          onClick={() => {
            setGeoMessage(null);
            setDrawing(false);
            setPreviewCircle(null);
            setDrawingPolygon((v) => !v);
            setPolygonPreview([]);
          }}
        >
          <Pencil className="size-4" aria-hidden />
          {drawingPolygon ? t.browse.mapPolygonDrawingHint : t.browse.mapPolygonDraw}
        </Button>
        <Button type="button" variant="secondary" size="sm" onClick={onNearMe}>
          <Crosshair className="size-4" aria-hidden />
          {t.browse.mapNearMe}
        </Button>
        {activeCircle || polygonFromQuery ? (
          <Button type="button" variant="ghost" size="sm" onClick={clearArea}>
            <Eraser className="size-4" aria-hidden />
            {t.browse.mapClearArea}
          </Button>
        ) : null}
        {activeCircle ? (
          <span className="text-[13px] font-semibold tabular-nums text-foreground">
            {t.browse.mapRadiusLabel}: {formatRadiusLabel(activeCircle.radiusKm)}
          </span>
        ) : null}
      </div>

      {geoMessage ? <Alert tone="warning">{geoMessage}</Alert> : null}
      {fetchError ? <Alert tone="danger">{fetchError}</Alert> : null}

      {data && data.excludedMissingCoords > 0 ? (
        <p className="text-[13px] text-muted-foreground">
          {t.browse.mapHiddenNoCoords.replace("{count}", String(data.excludedMissingCoords))}
        </p>
      ) : null}

      {data && !loading && items.length === 0 ? (
        <p className="text-[14px] text-muted-foreground">{t.browse.mapEmpty}</p>
      ) : null}

      <div className="shtepit-browse-map__frame relative overflow-hidden rounded-2xl border border-border shadow-subtle">
        {loading ? (
          <div className="pointer-events-none absolute inset-0 z-[500] flex items-center justify-center bg-background/40 text-[13px] text-muted-foreground backdrop-blur-[1px]">
            {t.browse.mapUpdating}
          </div>
        ) : null}
        <MapContainer
          center={KOSOVO_CENTER}
          zoom={DEFAULT_ZOOM}
          className="shtepit-browse-map__leaflet h-[min(70vh,520px)] w-full"
          scrollWheelZoom
        >
          <MapThemeTileLayer />
          <MapViewportSync items={items} circle={activeCircle} />
          <MapDrawInteractionMode drawActive={drawingPolygon} />
          <CircleDrawHandler
            enabled={drawing}
            onPreview={setPreviewCircle}
            onComplete={(circle) => {
              setDrawing(false);
              pushGeoQuery(circle);
            }}
          />
          <FreehandPolygonDrawHandler
            active={drawingPolygon}
            onStroke={setPolygonPreview}
            onComplete={(polygon) => {
              setDrawingPolygon(false);
              pushPolygonQuery(polygon);
            }}
          />
          {polygonPreview.length >= 2 ? (
            <Polyline
              positions={polygonPreview.map((p) => [p.lat, p.lng] as [number, number])}
              pathOptions={{ color: "var(--brand)", weight: 3, opacity: 0.85 }}
            />
          ) : null}
          {polygonPositions.length >= 3 ? (
            <Polygon
              positions={polygonPositions}
              pathOptions={{
                color: "var(--brand)",
                fillColor: "var(--brand)",
                fillOpacity: 0.12,
                weight: 2,
              }}
            />
          ) : null}
          {activeCircle ? (
            <Circle
              center={[activeCircle.lat, activeCircle.lng]}
              radius={activeCircle.radiusKm * 1000}
              pathOptions={{
                color: "var(--brand)",
                fillColor: "var(--brand)",
                fillOpacity: 0.12,
                weight: 2,
              }}
            />
          ) : null}
          {items.map((item) => (
            <Marker
              key={item.id}
              position={[item.latitude, item.longitude]}
              icon={pinIcon(item.transactionType)}
            >
              <Popup className="shtepit-map-popup-root" closeButton minWidth={240}>
                <ListingMapPopup item={item} />
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      {data ? (
        <p className="text-[13px] tabular-nums text-muted-foreground">
          {data.totalOnMap}{" "}
          {data.totalOnMap === 1 ? t.browse.mapPinOne : t.browse.mapPinMany}
          {activeCircle || polygonFromQuery ? ` · ${t.browse.mapFilteredByArea}` : ""}
        </p>
      ) : null}
    </div>
  );
}
