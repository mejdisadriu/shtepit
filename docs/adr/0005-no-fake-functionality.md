# 5. Unimplemented features must look unimplemented

Status: accepted (Phase 1)

## Context

NEXA has a long roadmap and will spend a long time partially built. The usual
failure is a dashboard full of controls that look real and do nothing: buttons
wired to no handler, charts drawn from placeholder numbers, integrations that
silently no-op because a key is absent. This erodes trust, hides real bugs, and
makes it impossible to tell working features from decoration.

Relying on discipline to avoid this does not work over a multi-year build.

## Decision

Honesty is enforced by structure, not intention.

**Integrations declare their own requirements.** Each entry in the integration
registry names the environment variables it needs. The UI derives its state
from whether those are actually configured. An unconfigured integration renders
a `NotConfigured` panel naming the missing variables and how to obtain them —
never a control that appears usable.

**Unbuilt modules are visible but explicitly unavailable.** Navigation shows the
product's shape, with unbuilt areas plainly labelled as not yet available rather
than hidden or linked to empty pages.

**No placeholder data.** Empty states say the data set is empty. Charts with no
data say so. Sample or seeded figures never appear outside an explicitly
labelled demonstration mode.

**Environment validation fails fast.** The configuration schema is validated at
startup. A feature that requires a missing variable disables itself
deliberately rather than failing at the moment a user clicks something.

## Consequences

Early versions look less complete than a mock-up would. That is the intent: what
is on screen is what genuinely works, so the product can be trusted and tested
honestly at every phase.
