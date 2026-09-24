# Phase 6b — assistant tools, UI blocks, confirmation, streaming

## Endpoints

| Route | Purpose |
|-------|---------|
| `POST /api/[orgSlug]/ai/turn` | Non-streaming agent turn |
| `POST /api/[orgSlug]/ai/turn/stream` | SSE streaming (default in UI when API key present) |
| `POST /api/[orgSlug]/ai/confirm` | Approve or reject a pending mutation (`actionId`, `decision`) |

Mutations never run on the turn path when `requiresConfirmation` is set; the executor returns `pending_confirmation` and audit logs `ai.tool_proposed`. Confirm executes via `executeConfirmedPendingAction`.

## Tools (12 new + 3 from 6a)

**Read / match**

| Tool | Permission |
|------|------------|
| `get_client` | `client:read` |
| `find_client_matches` | `client:read`, `property:read` |
| `find_property_matches` | `client:read`, `property:read` |

**Mutations (confirmation required)**

| Tool | Permission |
|------|------------|
| `update_client` | `client:write` |
| `update_property` | `property:write` |
| `create_task` | `task:write` |
| `create_followup` | `task:write` (creates task + due date) |

**Generate (read-only drafts)**

| Tool | Permission |
|------|------------|
| `summarize_client` | `client:read` |
| `summarize_property` | `property:read` |
| `generate_listing` | `property:read` |
| `generate_message` | `client:read` |
| `generate_business_summary` | `organization:read` |

Tools with `permissionMode: "any"` need at least one listed permission; others require all listed permissions plus `ai:use`.

## UI blocks

Successful turns include `ui.blocks`:

- `property_match_cards` — structured cards from `find_client_matches` / `find_property_matches`
- `confirmation` — pending mutation preview + `actionId`
- `summary_header` — optional titled section for generate tools

Rendered in `/[orgSlug]/assistant` via `assistant-blocks.tsx`.

## Streaming

When `ANTHROPIC_API_KEY` is set, the assistant panel uses `/ai/turn/stream` and falls back to `/ai/turn` on stream failure.

## Verification

```bash
pnpm test                    # includes src/tests/ai-phase-6b.test.ts
pnpm verify:ai-workflow      # live DB: search_clients → find_client_matches + property_match_cards JSON
pnpm verify:ai-turn          # Phase 6a smoke (optional)
```

## Limitations (6b)

- Pending confirmations: in-memory store, 15-minute TTL (not multi-instance safe).
- Generate tools: template-based copy, not full LLM rewrites inside the tool.
- Conversation history: not persisted across sessions.
