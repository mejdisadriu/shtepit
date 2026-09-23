import { NotConfigured } from "@/components/feedback/not-configured";
import { integrationStatus } from "@/lib/config/integrations";

export function NotConfiguredPanel() {
  return (
    <NotConfigured
      statuses={[integrationStatus("object_storage")]}
      heading="Uploads need object storage"
      intro="Property records work without uploads. Configure storage to attach photos and documents."
    />
  );
}
