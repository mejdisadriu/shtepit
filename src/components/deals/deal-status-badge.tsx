import { Badge } from "@/components/ui/badge";
import { DEAL_STATUS_LABELS, DEAL_STATUS_TONES, type DealStatus } from "@/lib/deals/domain";

const BADGE_TONE: Record<
  (typeof DEAL_STATUS_TONES)[DealStatus],
  "neutral" | "brand" | "warning" | "success" | "outline"
> = {
  neutral: "neutral",
  brand: "brand",
  warning: "warning",
  success: "success",
  muted: "outline",
};

export function DealStatusBadge({ status }: { status: DealStatus }) {
  return <Badge tone={BADGE_TONE[DEAL_STATUS_TONES[status]]}>{DEAL_STATUS_LABELS[status]}</Badge>;
}
