import Link from "next/link";

import { REQUIRED_MARKETPLACE_MIGRATIONS } from "@/lib/diagnostics/schema-readiness";
import type { SchemaReadinessReport } from "@/lib/diagnostics/schema-readiness";

export function MarketplaceSchemaNotReady({ report }: { report: SchemaReadinessReport }) {
  const pending = report.pendingMigrations.length > 0 ? report.pendingMigrations : [];
  const missingColumns = report.columnChecks.filter((c) => !c.present);

  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-xl flex-col justify-center px-3 py-16 sm:px-6">
      <p className="text-[11px] font-bold tracking-[0.2em] text-brand">Shtëpit</p>
      <h1 className="mt-3 text-xl font-semibold tracking-[-0.015em]">
        Platforma po përditësohet
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Baza e të dhënave në prod nuk është ende në të njëjtën version me kodin e ri. Faqja
        kryesore dhe listimet nuk ngarkohen derisa të aplikohen migrimet e mëposhtme. Agjencitë dhe
        hyrja vazhdojnë të funksionojnë.
      </p>

      {pending.length > 0 ? (
        <div className="mt-6 rounded-xl border border-border bg-muted/30 px-4 py-3">
          <p className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
            Migrime në pritje
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 font-mono text-[12px] text-foreground">
            {pending.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {missingColumns.length > 0 ? (
        <div className="mt-4 rounded-xl border border-border bg-muted/30 px-4 py-3">
          <p className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
            Kolona që mungojnë
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 font-mono text-[12px] text-foreground">
            {missingColumns.map((c) => (
              <li key={`${c.table}.${c.column}`}>
                {c.table}.{c.column}
              </li>
            ))}
          </ul>
          {pending.length === 0 ? (
            <p className="mt-2 text-[12px] text-muted-foreground">
              Skedarët e pritur: {REQUIRED_MARKETPLACE_MIGRATIONS.join(", ")}
            </p>
          ) : null}
        </div>
      ) : null}

      <p className="mt-6 text-sm text-muted-foreground">
        Për zgjidhje të plotë, ekzekuto{" "}
        <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[12px]">pnpm db:migrate</code>{" "}
        me <code className="font-mono text-[12px]">DATABASE_URL</code> të prod (Neon — URL direkt,
        jo pooler). Detaje:{" "}
        <code className="font-mono text-[12px]">docs/marketplace/phase-38.md</code>.
      </p>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/agencies"
          className="inline-flex rounded-lg border border-border bg-surface px-4 py-2 text-[13px] font-semibold hover:border-brand"
        >
          Shfletoni agjencitë
        </Link>
        <Link
          href="/sign-in"
          className="inline-flex rounded-lg border border-border bg-surface px-4 py-2 text-[13px] font-semibold hover:border-brand"
        >
          Hyr
        </Link>
      </div>
    </div>
  );
}