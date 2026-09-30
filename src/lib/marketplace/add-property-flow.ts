import { setSellIntentInSession } from "@/lib/marketplace/marketplace-mode";

/** Public private-seller listing form — no login required. Agencies still use CRM. */
export function navigateToAddProperty(router: { push: (href: string) => void }): void {
  setSellIntentInSession();
  router.push("/marketplace/list");
}
