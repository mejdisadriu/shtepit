"use client";

import Link from "next/link";

import { DealStatusBadge } from "@/components/deals/deal-status-badge";
import { Table, Td, Th, Thead, Tr } from "@/components/ui/misc";
import { TRANSACTION_LABELS } from "@/lib/properties/domain";
import type { DealSummary } from "@/lib/deals/queries/deals";
import { formatDateTime } from "@/lib/utils";

type DealsTableProps = {
  orgSlug: string;
  items: DealSummary[];
};

export function DealsTable({ orgSlug, items }: DealsTableProps) {
  if (items.length === 0) {
    return (
      <p className="rounded-[var(--radius-lg)] border border-dashed border-border px-6 py-12 text-center text-[13px] text-muted-foreground">
        No deals match your filters.
      </p>
    );
  }

  return (
    <Table>
      <Thead>
        <Tr>
          <Th>Client / property</Th>
          <Th>Status</Th>
          <Th>Type</Th>
          <Th>Agreed price</Th>
          <Th>Commission</Th>
          <Th>Agent</Th>
          <Th>Updated</Th>
        </Tr>
      </Thead>
      <tbody>
        {items.map((deal) => (
          <Tr key={deal.id}>
            <Td>
              <Link
                href={`/${orgSlug}/deals/${deal.id}`}
                className="font-medium text-foreground hover:underline"
              >
                {deal.clientName}
              </Link>
              <p className="text-[12px] text-muted-foreground">{deal.propertyTitle}</p>
            </Td>
            <Td>
              <DealStatusBadge status={deal.status} />
            </Td>
            <Td className="text-[13px]">{TRANSACTION_LABELS[deal.transactionType]}</Td>
            <Td className="tabular-nums text-[13px]">
              {deal.agreedPrice ? `${deal.currency} ${deal.agreedPrice}` : "—"}
            </Td>
            <Td className="tabular-nums text-[13px]">
              {deal.commissionAmount ? `${deal.currency} ${deal.commissionAmount}` : "—"}
            </Td>
            <Td className="text-[13px]">{deal.assignedAgentName ?? "—"}</Td>
            <Td className="text-[12px] text-muted-foreground">{formatDateTime(deal.updatedAt)}</Td>
          </Tr>
        ))}
      </tbody>
    </Table>
  );
}
