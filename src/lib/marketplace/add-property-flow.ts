import { setSellIntentInSession } from "@/lib/marketplace/marketplace-mode";

/** No-login listing on the public site. */
export function navigateToAddProperty(router: { push: (href: string) => void }): void {
  setSellIntentInSession();
  router.push("/list-property");
}
