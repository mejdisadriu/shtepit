import type { ReactNode } from "react";

import { ConsumerAuthShell } from "@/components/auth/consumer-auth-shell";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <ConsumerAuthShell>{children}</ConsumerAuthShell>;
}
