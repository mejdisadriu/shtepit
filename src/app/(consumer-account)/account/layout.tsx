import type { ReactNode } from "react";

import { ConsumerAccountShell } from "@/components/account/consumer-account-shell";
import { ensurePrivateSellerRouting } from "@/lib/auth/private-seller-routing";
import { requirePrivateSellerOrRedirect } from "@/lib/private-seller/guards";

export const dynamic = "force-dynamic";

export default async function AccountLayout({ children }: { children: ReactNode }) {
  const ctx = await requirePrivateSellerOrRedirect();
  await ensurePrivateSellerRouting(ctx.user.id);

  return (
    <ConsumerAccountShell emailVerified={ctx.user.emailVerified}>{children}</ConsumerAccountShell>
  );
}
