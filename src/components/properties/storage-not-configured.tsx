import "server-only";

import { NotConfigured } from "@/components/feedback/not-configured";
import type { IntegrationStatus } from "@/lib/config/integration-types";

/** Server-only — do not import from client components (pulls no env/integrations). */
export function NotConfiguredPanel({ status }: { status: IntegrationStatus }) {
  return (
    <NotConfigured
      statuses={[status]}
      heading="Uploads need object storage"
      intro="Property records work without uploads. Configure storage to attach photos and documents."
    />
  );
}
