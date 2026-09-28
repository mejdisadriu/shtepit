import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth/session";
import { listUserOrganizations } from "@/lib/authz/guards";
import { isAuthConfigured } from "@/lib/config/integrations";

export const dynamic = "force-dynamic";

/** Signed-in shortcut from marketplace header → first organization workspace. */
export default async function AgencyEntryPage() {
  if (!isAuthConfigured()) redirect("/");

  const session = await getSession();
  if (!session) redirect("/sign-in?next=%2Fagency");

  const organizations = await listUserOrganizations(session.user.id);
  if (organizations.length === 0) redirect("/organizations/new");

  redirect(`/${organizations[0]!.slug}`);
}
