# 4. Remain hosting-agnostic

Status: accepted (Phase 1)

## Context

The deployment target is undecided. Candidates include a managed platform with
serverless PostgreSQL, an all-in-one backend provider, and a self-hosted VPS.
Committing early would either delay Phase 1 or bake in a choice made for the
wrong reasons.

## Decision

Phase 1 builds against portable interfaces only. Specifically:

- Plain PostgreSQL over `DATABASE_URL`, with no provider-specific extensions
  beyond `pgvector`, which is available everywhere under consideration.
- Background jobs in PostgreSQL via `pg-boss`, not a platform job runner.
- File storage, when it arrives, behind an S3-compatible interface.
- No platform-specific runtime APIs, edge-only primitives, or proprietary
  key-value stores.
- Configuration entirely through environment variables.

## Consequences

Some platform conveniences are given up, and a small amount of adapter code
exists that a committed choice would not need.

The decision stays cheap to make later, and can be made on price and operations
once real usage patterns are known rather than guessed.

## Revisit when

The owner selects a deployment target. At that point the adapters can collapse
toward it, but the database-level tenancy model must not change.
