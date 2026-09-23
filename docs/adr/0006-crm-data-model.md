# 0006 — One contact record, many pipeline stages

Status: accepted (Phase 2)

## Context

Phase 2 asks for both "leads" and "clients", a single list of fields covering
both, and one pipeline that runs from `new` to `won`:

```
New → Contacted → Qualified → Active → Viewing → Offer → Won → Lost
```

The obvious CRM precedent is Salesforce, where a Lead is a separate object that
is *converted* into a Contact. That split exists because Salesforce serves
businesses selling to other businesses, where a lead is an unqualified
name on a list and a contact belongs to an account that may not exist yet.

Real estate does not work that way. The person who submits a portal enquiry on
Tuesday is the same person who views a flat on Saturday and signs in March.
Nothing about them changes at qualification except how far along they are.

## Decision

One table, `clients`, carrying a `stage` column. Leads and clients are
**filtered views of the same rows**, not different tables:

| Nav item | Stages |
| --- | --- |
| Leads | `new`, `contacted`, `qualified` |
| Clients | `active`, `viewing`, `offer`, `won` |
| Either, filtered | `lost` |

Qualifying a lead is `UPDATE clients SET stage = 'active'`. There is no
conversion step, no duplicated columns, and no moment where the same person
exists as two rows that can drift apart.

`docs/adr/0002` already forbids cross-tenant leakage; this decision adds
composite foreign keys so that a note, task, or activity cannot reference a
client in another organization even if row-level security were misconfigured:

```sql
FOREIGN KEY (organization_id, client_id)
  REFERENCES clients (organization_id, id) ON DELETE CASCADE
```

The same technique pins `assigned_agent_id` to `memberships (organization_id,
user_id)`, so a client cannot be assigned to someone who is not a member of
that organization. The database rejects it rather than trusting the service
layer to check.

## Visibility

Everyone in an organization can **read** every client in it. A brokerage is a
shared book of business, and hiding colleagues' clients makes cover during
holidays and handovers impossible.

Writing is narrower:

| Action | Who |
| --- | --- |
| Read any client | every role including Viewer |
| Create | Agent and above |
| Edit any client | Manager and above |
| Edit **assigned** client | the assigned agent, via `client:update_own` |
| Reassign | Manager and above |
| Delete | Admin and above |

`client:update_own` is checked against the row, not just the role, so an agent
editing someone else's client is refused by the service layer before any write.

## Consequences

Good:

- No conversion bug class, because there is no conversion.
- One search index, one permission set, one detail page.
- Pipeline reporting is a `GROUP BY stage` over one table.

Costs:

- A "lead" is a concept in the interface rather than in the schema, so the
  boundary is a constant (`LEAD_STAGES`) that both the UI and queries import.
  Moving a stage between the two lists is a one-line change, which is the point.
- Sellers and landlords will eventually need fields a buyer does not have
  (an address to sell rather than a budget to spend). When that arrives it is a
  `kind` column plus nullable columns, not a new table. Phase 2 stores only
  buyer-side requirements because that is all Phase 2 was asked for.

## Alternatives rejected

**Separate `leads` and `clients` tables.** Duplicates fourteen columns and
needs a conversion routine that is lossy by construction: activities and notes
recorded against the lead must either be re-parented or orphaned.

**`contacts` plus a separate `requirements` table**, letting one person hold
several search briefs. Genuinely better for the minority of clients who look
for a home and an investment simultaneously, but it makes every list query a
join and every filter ambiguous ("budget under 300k" — for which brief?).
Deferred until a real requirement for it appears; the migration path is to move
the requirement columns out into a child table, which is mechanical.
