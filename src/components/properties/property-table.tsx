"use client";

import Link from "next/link";

import { PropertyStatusBadge } from "@/components/properties/status-badge";
import { Table, Td, Th, Thead, Tr } from "@/components/ui/misc";
import {
  formatPropertyPrice,
  TRANSACTION_LABELS,
  type PropertyStatus,
  type TransactionType,
} from "@/lib/properties/domain";
import type { PropertySummary } from "@/lib/properties/queries/properties";
import { formatDateTime } from "@/lib/utils";

export function PropertyTable({
  orgSlug,
  items,
}: {
  orgSlug: string;
  items: PropertySummary[];
}) {
  if (items.length === 0) {
    return (
      <p className="rounded-[var(--radius-lg)] border border-dashed border-border px-6 py-12 text-center text-[13px] text-muted-foreground">
        No properties match your filters. Create a listing to get started.
      </p>
    );
  }

  return (
    <div className="overflow-hidden rounded-[var(--radius-lg)] border border-border bg-card">
      <Table>
        <Thead>
          <Tr>
            <Th className="w-16"> </Th>
            <Th>Listing</Th>
            <Th>Status</Th>
            <Th className="hidden md:table-cell">Price</Th>
            <Th className="hidden lg:table-cell">Agent</Th>
            <Th className="hidden sm:table-cell">Updated</Th>
          </Tr>
        </Thead>
        <tbody>
          {items.map((item) => (
            <Tr key={item.id}>
              <Td>
                {item.coverUrl ? (
                  <div className="relative size-12 overflow-hidden rounded-md bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.coverUrl} alt="" className="size-full object-cover" />
                  </div>
                ) : (
                  <div className="size-12 rounded-md bg-muted" />
                )}
              </Td>
              <Td>
                <Link
                  href={`/${orgSlug}/properties/${item.id}`}
                  className="font-medium text-foreground hover:text-brand"
                >
                  {item.title}
                </Link>
                <p className="text-[12px] text-muted-foreground">
                  {TRANSACTION_LABELS[item.transactionType as TransactionType]}
                  {item.city ? ` · ${item.city}` : ""}
                </p>
              </Td>
              <Td>
                <PropertyStatusBadge status={item.status as PropertyStatus} />
              </Td>
              <Td className="hidden md:table-cell">
                {formatPropertyPrice(item.price, item.currency) ?? "—"}
              </Td>
              <Td className="hidden lg:table-cell text-muted-foreground">
                {item.listingAgentName ?? "Unassigned"}
              </Td>
              <Td className="hidden sm:table-cell text-[12px] text-muted-foreground">
                {formatDateTime(item.updatedAt)}
              </Td>
            </Tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}
