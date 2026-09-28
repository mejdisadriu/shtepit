import type { PublicListingSummary } from "@/lib/marketplace/queries";
import { formatPropertyPrice } from "@/lib/properties/domain";

export function normalizeWhatsAppPhone(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  let digits = trimmed.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0") && digits.length >= 8 && digits.length <= 10) {
    digits = `383${digits.slice(1)}`;
  }
  if (digits.length < 8 || digits.length > 15) return null;
  return digits;
}

function listingLocationLine(listing: PublicListingSummary): string {
  const country =
    "country" in listing && typeof listing.country === "string" ?
      listing.country.trim()
    : null;
  return [listing.neighborhood, listing.city, country].filter(Boolean).join(", ");
}

export function buildListingWhatsAppMessage(
  listing: PublicListingSummary,
  appOrigin: string,
): string {
  const origin = appOrigin.replace(/\/$/, "");
  const listingUrl = `${origin}/marketplace/${listing.id}`;
  const price = formatPropertyPrice(listing.price, listing.currency) ?? "Price on request";
  const location = listingLocationLine(listing) || "Kosovo";
  const agencyLine =
    listing.agency.showName && listing.agency.name?.trim()
      ? `Agjenci: ${listing.agency.name.trim()}\n`
      : "";

  const photoLine = listing.coverImageUrl
    ? `Foto: ${origin}${listing.coverImageUrl.startsWith("/") ? "" : "/"}${listing.coverImageUrl}\n`
    : "";

  return [
    "Përshëndetje! Jam i interesuar për këtë pronë në Shtepit.com:",
    "",
    agencyLine.trim(),
    `🏠 ${listing.title}`,
    `📍 ${location}`,
    `💶 ${price}`,
    `🔑 ID: ${listing.id}`,
    "",
    listingUrl,
    photoLine.trim(),
    "",
    "A mund të më jepni më shumë informacion?",
  ]
    .filter((line, index, arr) => line !== "" || (index > 0 && arr[index - 1] !== ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function resolveMarketplaceWhatsAppPhone(
  listing: Pick<PublicListingSummary, "whatsappPhone" | "contactPhone">,
): string | null {
  const dedicated = listing.whatsappPhone?.trim();
  if (dedicated) return dedicated;
  return listing.contactPhone?.trim() || null;
}

export function buildListingWhatsAppHrefForListing(
  listing: PublicListingSummary,
  appOrigin: string,
): string | null {
  const phone = resolveMarketplaceWhatsAppPhone(listing);
  if (!phone) return null;
  return buildListingWhatsAppHref(listing, appOrigin, phone);
}

export function buildListingWhatsAppHref(
  listing: PublicListingSummary,
  appOrigin: string,
  contactPhone: string,
): string | null {
  const phone = normalizeWhatsAppPhone(contactPhone);
  if (!phone) return null;
  const text = buildListingWhatsAppMessage(listing, appOrigin);
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
