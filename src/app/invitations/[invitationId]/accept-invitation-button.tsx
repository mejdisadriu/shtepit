"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { acceptInvitationAction } from "./actions";
import { Button } from "@/components/ui/button";

export function AcceptInvitationButton({ invitationId }: { invitationId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  return (
    <Button
      className="w-full"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const result = await acceptInvitationAction(invitationId);
        setBusy(false);
        if (!result.ok) {
          toast.error(result.message);
          return;
        }
        toast.success("Welcome to the team!");
        router.push(`/${result.orgSlug}`);
        router.refresh();
      }}
    >
      Accept invitation
    </Button>
  );
}
