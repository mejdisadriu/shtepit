import Link from "next/link";

import { requirePrivateSeller } from "@/lib/private-seller/guards";
import { listPrivateSellerInquiries } from "@/lib/private-seller/queries";

function formatWhen(date: Date) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default async function AccountInquiriesPage() {
  const ctx = await requirePrivateSeller();
  const inquiries = await listPrivateSellerInquiries(ctx);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">Inquiries</h1>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Messages from buyers on your Shtepit listings.
        </p>
      </div>

      {inquiries.length === 0 ? (
        <p className="rounded-[var(--radius-lg)] border border-border/80 bg-surface/50 px-4 py-8 text-center text-[13px] text-muted-foreground">
          No inquiries yet. When someone contacts you from a listing, it appears here.
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-[var(--radius-lg)] border border-border/80 bg-surface/40">
          {inquiries.map((row) => (
            <li key={row.id} className="space-y-2 px-4 py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-[15px] font-semibold text-foreground">{row.name}</p>
                <time className="text-[12px] text-muted-foreground" dateTime={row.receivedAt.toISOString()}>
                  {formatWhen(row.receivedAt)}
                </time>
              </div>
              <p className="text-[13px] text-muted-foreground">
                Re:{" "}
                <Link
                  href={`/account/properties/${row.propertyId}/edit`}
                  className="font-medium text-brand hover:underline"
                >
                  {row.propertyTitle}
                </Link>
              </p>
              {row.email ? (
                <p className="text-[13px]">
                  Email:{" "}
                  <a href={`mailto:${row.email}`} className="text-brand hover:underline">
                    {row.email}
                  </a>
                </p>
              ) : null}
              {row.phone ? (
                <p className="text-[13px]">
                  Phone:{" "}
                  <a href={`tel:${row.phone}`} className="text-brand hover:underline">
                    {row.phone}
                  </a>
                </p>
              ) : null}
              {row.message ? (
                <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-foreground/90">
                  {row.message}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
