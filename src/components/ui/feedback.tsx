import { cva, type VariantProps } from "class-variance-authority";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  OctagonAlert,
} from "lucide-react";
import type * as React from "react";

import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------
 * Skeleton — shown while real content loads. Sized to match what replaces it,
 * so the layout does not jump.
 * ---------------------------------------------------------------------- */

export function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("shimmer rounded-[var(--radius-sm)]", className)}
      aria-hidden
      {...props}
    />
  );
}

export function SkeletonText({
  lines = 3,
  className,
}: {
  lines?: number;
  className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton
          key={index}
          className="h-3.5"
          style={{ width: `${100 - index * 12}%` }}
        />
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------
 * Spinner
 * ---------------------------------------------------------------------- */

export function Spinner({
  className,
  label = "Loading",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <span role="status" aria-live="polite" className="inline-flex items-center">
      <Loader2 className={cn("size-4 animate-spin text-muted-foreground", className)} />
      <span className="sr-only">{label}</span>
    </span>
  );
}

/** Full-region loading state, used by route-level loading.tsx files. */
export function LoadingRegion({ label = "Loading" }: { label?: string }) {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-3">
      <Spinner className="size-5" label={label} />
      <p className="text-[13px] text-muted-foreground">{label}…</p>
    </div>
  );
}

/* -------------------------------------------------------------------------
 * Alert
 * ---------------------------------------------------------------------- */

const alertVariants = cva(
  "flex gap-3 rounded-[var(--radius-lg)] border p-4 text-[13px] leading-relaxed",
  {
    variants: {
      tone: {
        info: "border-border bg-subtle text-foreground",
        success: "border-success/25 bg-success-subtle text-foreground",
        warning: "border-warning/30 bg-warning-subtle text-foreground",
        danger: "border-danger/30 bg-danger-subtle text-foreground",
      },
    },
    defaultVariants: { tone: "info" },
  },
);

const ALERT_ICONS = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: OctagonAlert,
} as const;

export type AlertProps = React.ComponentProps<"div"> &
  VariantProps<typeof alertVariants> & { title?: string };

export function Alert({ className, tone = "info", title, children, ...props }: AlertProps) {
  const Icon = ALERT_ICONS[tone ?? "info"];
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn(alertVariants({ tone }), className)}
      {...props}
    >
      <Icon
        className={cn(
          "mt-px size-4 shrink-0",
          tone === "danger" && "text-danger",
          tone === "warning" && "text-warning",
          tone === "success" && "text-success",
          tone === "info" && "text-muted-foreground",
        )}
        aria-hidden
      />
      <div className="space-y-1">
        {title ? <p className="font-semibold text-foreground">{title}</p> : null}
        {children ? <div className="text-muted-foreground">{children}</div> : null}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------
 * Empty state — says plainly that there is no data, and never invents any.
 * ---------------------------------------------------------------------- */

export type EmptyStateProps = {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
};

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-border px-6 py-14 text-center",
        className,
      )}
    >
      {Icon ? (
        <span className="mb-4 flex size-10 items-center justify-center rounded-full bg-muted">
          <Icon className="size-4.5 text-muted-foreground" />
        </span>
      ) : null}
      <p className="text-sm font-semibold text-foreground">{title}</p>
      {description ? (
        <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
