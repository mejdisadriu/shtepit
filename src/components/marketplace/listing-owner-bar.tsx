import Link from "next/link";

import { getSession } from "@/lib/auth/session";
import { resolveListingManageLink } from "@/lib/marketplace/listing-manage-link";

export async function ListingOwnerBar(props: {
  propertyId: string;
  organizationId: string;
  createdById: string | null;
}) {
  const session = await getSession();
  if (!session) return null;

  const manage = await resolveListingManageLink({
    userId: session.user.id,
    propertyId: props.propertyId,
    organizationId: props.organizationId,
    createdById: props.createdById,
  });
  if (!manage) return null;

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 rounded-[var(--radius-lg)] border border-brand/30 bg-brand-subtle/40 px-4 py-3 text-[13px]">
      <span className="font-medium text-foreground">Kjo është pronë e juaj.</span>
      <Link
        href={manage.editHref}
        className="font-semibold text-brand hover:underline"
      >
        Ndrysho ose fshi
      </Link>
      {manage.label === "account" ? (
        <Link href="/account/properties" className="text-muted-foreground hover:text-brand">
          Paneli im
        </Link>
      ) : null}
    </div>
  );
}
