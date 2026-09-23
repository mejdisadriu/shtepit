import { STAGE_LABELS, STAGE_TONES, type Stage } from "@/lib/crm/domain";
import { cn } from "@/lib/utils";

const toneClass: Record<(typeof STAGE_TONES)[Stage], string> = {
  neutral: "bg-muted text-muted-foreground",
  info: "bg-sky-500/10 text-sky-800 dark:text-sky-200",
  brand: "bg-brand-subtle text-brand",
  warning: "bg-amber-500/10 text-amber-900 dark:text-amber-100",
  success: "bg-emerald-500/10 text-emerald-800 dark:text-emerald-200",
  muted: "bg-muted/80 text-muted-foreground",
};

export function StageBadge({
  stage,
  className,
}: {
  stage: Stage;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium tracking-wide",
        toneClass[STAGE_TONES[stage]],
        className,
      )}
    >
      {STAGE_LABELS[stage]}
    </span>
  );
}
