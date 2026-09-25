import { GlassMapFrame } from "@/components/marketplace/spatial/glass-map-frame";

export function ListingLocationMap({
  latitude,
  longitude,
  label,
  price = null,
  currency = "EUR",
  coverUrl = null,
  title,
  propertyId,
}: {
  latitude: string;
  longitude: string;
  label: string;
  price?: string | null;
  currency?: string;
  coverUrl?: string | null;
  title?: string;
  propertyId?: string;
}) {
  const lat = Number(latitude);
  const lon = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

  const delta = 0.012;
  const bbox = [lon - delta, lat - delta, lon + delta, lat + delta].join("%2C");
  const embedSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lon}`;
  const mapsHref = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=15/${lat}/${lon}`;

  return (
    <GlassMapFrame
      label={label}
      price={price}
      currency={currency}
      embedSrc={embedSrc}
      mapsHref={mapsHref}
      coverUrl={coverUrl}
      title={title}
      propertyId={propertyId}
    />
  );
}
