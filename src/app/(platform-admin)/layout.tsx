import type { ReactNode } from "react";

import { Toaster } from "sonner";

export default function PlatformAdminRootLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <Toaster theme="dark" position="top-right" richColors />
    </>
  );
}