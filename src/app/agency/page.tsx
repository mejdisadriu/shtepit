import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth/session";
import { getAccountKindForUser } from "@/lib/auth/account-kind";
import { filterAgencyOrganizations } from "@/lib/auth/account-routing";
import { listUserOrganizations } from "@/lib/authz/guards";
import { isAuthConfigured } from "@/lib/config/integrations";

export const dynamic = "force-dynamic";

/** Signed-in shortcut from marketplace header → first organization workspace. */
export default async function AgencyEntryPage() {
  if (!isAuthConfigured()) redirect("/");

  const session = await getSession();
  if (!session) redirect("/sign-in?next=%2Fagency");

  const organizations = await listUserOrganizations(session.user.id);
  const agencies = filterAgencyOrganizations(organizations);
  const kind = await getAccountKindForUser(session.user.id);

  if (kind === "private") {
    redirect("/account");
  }
  if (agencies.length === 0) redirect(kind === "agency" ? "/organizations/new" : "/account");

  redirect(`/${agencies[0]!.slug}`);
}
