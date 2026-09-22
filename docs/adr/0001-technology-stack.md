# 1. Technology stack

Status: accepted (Phase 1)

## Context

NEXA will eventually span roughly twenty-eight feature areas across a
multi-tenant SaaS, including vector search, AI memory, background automation,
and publicly hosted agency websites. The machine had no toolchain at all, so
every choice is open. The priority order given is correctness, maintainability,
security, scalability, UX, performance, AI reliability.

## Decision

| Concern | Choice |
| --- | --- |
| Framework | Next.js 15, App Router |
| Language | TypeScript, `strict` |
| Package manager | pnpm |
| Database | PostgreSQL 16 with `pgvector` |
| Data access | Drizzle ORM |
| Styling | Tailwind CSS v4 with shadcn/ui primitives |
| Validation | Zod at every boundary |
| Background jobs | `pg-boss` (PostgreSQL-backed) |
| Tests | Vitest for units, Playwright for flows |

Drizzle is chosen over Prisma because row-level security and `pgvector` both
require SQL-level control that Prisma makes awkward.

Vector storage lives in the main PostgreSQL database rather than a dedicated
vector service. Embeddings stay transactionally consistent with the rows they
describe and fall under the same tenant isolation policies. A separate vector
store would be a second place isolation could fail.

`pg-boss` keeps the job queue in PostgreSQL, so durable scheduling needs no
extra infrastructure and no vendor. It can be replaced later if job volume
justifies dedicated infrastructure.

## Consequences

One database to operate, back up, and secure. Job processing shares the
database's capacity, which is fine at expected early scale and is the first
thing to revisit under load.

## Revisit when

Job throughput or vector index size begins to affect transactional query
latency.
