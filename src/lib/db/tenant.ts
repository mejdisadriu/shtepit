/**
 * Tenant-scoped database access.
 *
 * Opens a transaction, drops to the unprivileged `nexa_app` role, and pins
 * `app.current_organization_id` for its duration. Every row-level security
 * policy compares against that setting, so a query that forgets to filter by
 * organization returns nothing instead of another tenant's data.
 *
 * Both the role change and the setting are transaction-local, so they cannot
 * leak to the next user of a pooled connection.
 */
import { sql, type ExtractTablesWithRelations, type SQL } from "drizzle-orm";
import type { PgTransaction } from "drizzle-orm/pg-core";
import type { PostgresJsQueryResultHKT } from "drizzle-orm/postgres-js";

import { getDb } from "./client";
import { schema } from "./schema";

type Schema = typeof schema;

/** The transaction handle application code receives inside withOrgContext. */
export type AppTransaction = PgTransaction<
  PostgresJsQueryResultHKT,
  Schema,
  ExtractTablesWithRelations<Schema>
>;

/** The minimum a transaction must support for the tenant context to be set. */
export type TenantTransaction = {
  execute: (query: SQL) => Promise<unknown>;
};

type TransactionCapable<TTx> = {
  transaction: <R>(fn: (tx: TTx) => Promise<R>) => Promise<R>;
};

export type MarketplaceDb = TransactionCapable<AppTransaction>;

/**
 * Runs `fn` against an explicit database in the scope of one organization.
 * Exported so the test harness can exercise this exact code path against its
 * own database instance.
 */
export async function runInOrgContext<TTx extends TenantTransaction, T>(
  db: TransactionCapable<TTx>,
  organizationId: string,
  fn: (tx: TTx) => Promise<T>,
): Promise<T> {
  if (!organizationId) {
    throw new Error("runInOrgContext requires an organization id");
  }

  return db.transaction(async (tx) => {
    // Order matters: drop privileges first, then set the scope.
    await tx.execute(sql`SET LOCAL ROLE nexa_app`);
    await tx.execute(
      sql`SELECT set_config('app.current_organization_id', ${organizationId}, true)`,
    );
    return fn(tx);
  });
}

async function runMarketplacePublicRead<TTx extends TenantTransaction, T>(
  db: TransactionCapable<TTx>,
  fn: (tx: TTx) => Promise<T>,
): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`SET LOCAL ROLE nexa_app`);
    await tx.execute(
      sql`SELECT set_config('app.marketplace_public_read', 'true', true)`,
    );
    return fn(tx);
  });
}

/** Test harness entry point for public marketplace queries. */
export async function runInMarketplacePublicRead<TTx extends TenantTransaction, T>(
  db: TransactionCapable<TTx>,
  fn: (tx: TTx) => Promise<T>,
): Promise<T> {
  return runMarketplacePublicRead(db, fn);
}

export async function withMarketplacePublicRead<T>(
  fn: (tx: AppTransaction) => Promise<T>,
): Promise<T> {
  return runMarketplacePublicRead(getDb(), fn);
}

/** Runs `fn` against the application database, scoped to one organization. */
export async function withOrgContext<T>(
  organizationId: string,
  fn: (tx: AppTransaction) => Promise<T>,
): Promise<T> {
  return runInOrgContext(getDb(), organizationId, fn);
}
