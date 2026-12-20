import { AccountPropertyForm } from "@/components/account/account-property-form";
import { isObjectStorageConfigured } from "@/lib/config/integrations";
import { requirePrivateSeller } from "@/lib/private-seller/guards";

export default async function AccountNewPropertyPage() {
  const ctx = await requirePrivateSeller();
  const storageReady = isObjectStorageConfigured();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">Add property</h1>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Publish directly to Shtepit.com from your account.
        </p>
      </div>
      <AccountPropertyForm
        mode="create"
        storageReady={storageReady}
        defaults={{
          contactEmail: ctx.user.email,
        }}
      />
    </div>
  );
}
