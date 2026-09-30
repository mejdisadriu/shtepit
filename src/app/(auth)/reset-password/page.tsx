import type { Metadata } from "next";
import { Suspense } from "react";

import { NotConfigured } from "@/components/feedback/not-configured";
import { unmetAuthRequirements } from "@/lib/config/integrations";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = { title: "Reset password" };

export const dynamic = "force-dynamic";

export default function ResetPasswordPage() {
  const unmet = unmetAuthRequirements();

  return (
    <div className="mt-2">
      {unmet.length > 0 ? (
        <NotConfigured
          statuses={unmet}
          heading="Password reset is unavailable"
          intro="This instance cannot reset passwords until authentication is configured."
        />
      ) : (
        <Suspense fallback={null}>
          <ResetPasswordForm />
        </Suspense>
      )}
    </div>
  );
}
