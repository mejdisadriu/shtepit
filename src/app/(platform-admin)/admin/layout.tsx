import type { ReactNode } from "react";
import { notFound } from "next/navigation";

import { PlatformAdminShell } from "@/components/platform-admin/platform-admin-shell";
import { getPlatformAdminContext } from "@/lib/platform-admin/guards";

export const dynamic = "force-dynamic";

export default async function PlatformAdminLayout({ children }: { children: ReactNode }) {
  const ctx = await getPlatformAdminContext();
  if (!ctx?.user.email) notFound();

  return (
    <PlatformAdminShell adminEmail={ctx.user.email}>
      {children}
    </PlatformAdminShell>
  );
}