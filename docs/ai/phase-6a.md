# Phase 6a — agentic AI infrastructure

## Flow

```
User message
  → Intent router (data vs direct)
  → Context builder (org, role, permissions)
  → Permission check (`ai:use` + per-tool data permissions)
  → Model + tool selection (AIProvider)
  → Tool execution (registry, validation, audit)
  → Response builder (Confirmed / Inferred / Unknown)
```

## Rules

- Tools never accept organization scope from the model; `organizationId` comes from `OrgContext` only.
- Unconfigured AI (`ANTHROPIC_API_KEY` missing) returns explicit not-configured errors — no fabricated answers.
- Rate limit: `AI_MAX_CALLS_PER_USER_PER_MINUTE` per user (in-memory in 6a).

## Phase 6a tools

| Tool | Permission |
|------|------------|
| `search_clients` | `client:read` |
| `search_properties` | `property:read` |
| `get_property` | `property:read` |

## Phase 6b (not implemented)

- Additional tools (tasks, mutations, matching, marketplace)
- Command palette integration and UI actions
- Streaming responses and conversation persistence
- External rate-limit store and cost accounting dashboards
