import { AccountSettingsPanel } from "@/components/account/account-settings-panel";
import { getSellerProfile } from "@/lib/account/seller-profile";
import { requirePrivateSeller } from "@/lib/private-seller/guards";

import { confirmEmailChangeToken } from "./actions";

export const dynamic = "force-dynamic";

export default async function AccountSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ emailToken?: string }>;
}) {
  const ctx = await requirePrivateSeller();
  const profile = await getSellerProfile(ctx.user.id);
  if (!profile) {
    return <p className="text-[13px] text-muted-foreground">Llogaria nuk u gjet.</p>;
  }

  const params = await searchParams;
  const emailTokenMessage = params.emailToken
    ? await confirmEmailChangeToken(params.emailToken)
    : null;

  return (
    <div className="space-y-6">
      <header className="agency-page-header space-y-1">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">Cilësimet</h1>
        <p className="text-[13px] text-muted-foreground">
          Profili yt si shitës privat në Shtepit.
        </p>
      </header>

      <AccountSettingsPanel profile={profile} emailTokenMessage={emailTokenMessage} />
    </div>
  );
}
