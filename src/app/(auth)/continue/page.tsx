import { redirect } from "next/navigation";

import { resolvePostLoginPath } from "@/lib/auth/post-login-routing";
import { getSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

/** OAuth and other flows land here, then route to /account vs Nexa. */
export default async function AuthContinuePage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/sign-in");

  const params = await searchParams;
  redirect(await resolvePostLoginPath(params.next));
}
