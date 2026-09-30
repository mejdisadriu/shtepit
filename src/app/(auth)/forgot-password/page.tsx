import type { Metadata } from "next";

import { NotConfigured } from "@/components/feedback/not-configured";
import { unmetAuthRequirements } from "@/lib/config/integrations";
import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = { title: "Forgot password" };

export const dynamic = "force-dynamic";

export default function ForgotPasswordPage() {
  const unmet = unmetAuthRequirements();

  return (
    <div className="mt-2">
      {unmet.length > 0 ? (
        <NotConfigured
          statuses={unmet}
          heading="Password reset is unavailable"
          intro="This instance cannot send reset emails until authentication is configured."
        />
      ) : (
        <ForgotPasswordForm />
      )}
    </div>
  );
}
