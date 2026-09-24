export function ListingLocationMap({
  latitude,
  longitude,
  label,
}: {
  latitude: string;
  longitude: string;
  label: string;
}) {
  const lat = Number(latitude);
  const lon = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

  const delta = 0.012;
  const bbox = [lon - delta, lat - delta, lon + delta, lat + delta].join("%2C");
  const embedSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lon}`;
  const mapsHref = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=15/${lat}/${lon}`;

  return (
    <section id="listing-location" className="scroll-mt-24 space-y-3">
      <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-foreground">Location</h2>
      <p className="text-[14px] text-muted-foreground">{label}</p>
      <div className="overflow-hidden rounded-[var(--radius-xl)] border border-border">
        <iframe
          title={`Map showing ${label}`}
          src={embedSrc}
          className="aspect-[16/10] w-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
      <a
        href={mapsHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-block text-[13px] font-medium text-brand hover:underline"
      >
        Open in OpenStreetMap
      </a>
    </section>
  );
}
