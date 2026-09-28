import type { ReactNode } from "react";

import { OverviewSectionLayout } from "./overview-section-layout";

export default async function OverviewDetailLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  return <OverviewSectionLayout orgSlug={orgSlug}>{children}</OverviewSectionLayout>;
}
