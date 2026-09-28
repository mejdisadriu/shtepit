/** 30-day cooldown after changing organization display name. */

export const ORGANIZATION_NAME_COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000;

export function organizationNameRenameEligibility(
  nameChangedAt: Date | null,
  now = new Date(),
): { allowed: boolean; nextEligibleAt: Date | null } {
  if (!nameChangedAt) {
    return { allowed: true, nextEligibleAt: null };
  }
  const nextEligibleAt = new Date(nameChangedAt.getTime() + ORGANIZATION_NAME_COOLDOWN_MS);
  if (now.getTime() >= nextEligibleAt.getTime()) {
    return { allowed: true, nextEligibleAt: null };
  }
  return { allowed: false, nextEligibleAt };
}
