import { setSellIntentInSession } from "@/lib/marketplace/marketplace-mode";

/** Agency listing entry — same honest path as prior Sell nav (sign-in → org). */
export function navigateToAddProperty(router: { push: (href: string) => void }): void {
  setSellIntentInSession();
  router.push("/sign-in");
}
