"use client";

export function ListingCardPeekImage({
  coverUrl,
  peekUrl,
  title,
}: {
  coverUrl: string;
  peekUrl: string | null;
  title: string;
}) {
  const hasPeek = Boolean(peekUrl && peekUrl !== coverUrl);

  return (
    <div className="marketplace-peek-zoom relative size-full">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={coverUrl}
        alt=""
        className={`marketplace-peek-cover absolute inset-0 size-full object-cover ${hasPeek ? "" : "opacity-100"}`}
        loading="lazy"
        decoding="async"
      />
      {hasPeek ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={peekUrl!}
          alt=""
          className="marketplace-peek-second absolute inset-0 size-full object-cover"
          loading="lazy"
          decoding="async"
        />
      ) : null}
      <span className="marketplace-peek-rim" aria-hidden />
      <span className="sr-only">{title}</span>
    </div>
  );
}
