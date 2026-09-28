import type { AuditEntry } from "@/lib/audit/log";
import { Table, Td, Th, Thead, Tr } from "@/components/ui/misc";
import { formatDateTime } from "@/lib/utils";

function formatMetadata(metadata: Record<string, unknown>): string {
  const keys = Object.keys(metadata);
  if (keys.length === 0) return "—";
  try {
    return JSON.stringify(metadata);
  } catch {
    return "—";
  }
}

export function AuditEventsTable({ events }: { events: AuditEntry[] }) {
  return (
    <Table>
      <Thead>
        <tr>
          <Th>Action</Th>
          <Th>Resource</Th>
          <Th>Who</Th>
          <Th>When</Th>
          <Th>Details</Th>
        </tr>
      </Thead>
      <tbody>
        {events.map((event) => (
          <Tr key={event.id}>
            <Td className="font-mono text-[12px] font-medium text-foreground">{event.action}</Td>
            <Td className="max-w-[10rem] truncate text-[13px] text-muted-foreground">
              {event.resourceType}
              {event.resourceId ? (
                <span className="block font-mono text-[11px] opacity-80">{event.resourceId}</span>
              ) : null}
            </Td>
            <Td className="text-[13px] font-medium text-foreground">
              {event.actorName ?? event.actorEmail ?? "System"}
            </Td>
            <Td className="whitespace-nowrap text-[13px] text-muted-foreground">
              {formatDateTime(event.createdAt)}
            </Td>
            <Td className="max-w-xs truncate font-mono text-[11px] text-muted-foreground">
              {formatMetadata(event.metadata)}
            </Td>
          </Tr>
        ))}
      </tbody>
    </Table>
  );
}
