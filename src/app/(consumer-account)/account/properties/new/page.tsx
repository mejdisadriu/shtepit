import { AccountPropertyWizard } from "@/components/account/account-property-wizard";
import { isObjectStorageConfigured } from "@/lib/config/integrations";
import { requirePrivateSeller } from "@/lib/private-seller/guards";

export default async function AccountNewPropertyPage() {
  const ctx = await requirePrivateSeller();
  const storageReady = isObjectStorageConfigured();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">Publish a property</h1>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Step-by-step wizard — save a draft anytime, publish when ready.
        </p>
      </div>
      <AccountPropertyWizard
        storageReady={storageReady}
        defaults={{
          contactEmail: ctx.user.email,
        }}
      />
    </div>
  );
}
