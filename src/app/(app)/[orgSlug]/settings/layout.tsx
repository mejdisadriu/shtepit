import type { ReactNode } from "react";

import { SettingsSectionLayout } from "./settings-section-layout";

export default async function SettingsLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;

  return <SettingsSectionLayout orgSlug={orgSlug}>{children}</SettingsSectionLayout>;
}
