import { notFound } from "next/navigation";

import { requirePlatformAdmin } from "@/lib/platform-admin/guards";
import { getPlatformUserDetail } from "@/lib/platform-admin/queries/users";

export const dynamic = "force-dynamic";

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  await requirePlatformAdmin("/admin/users");
  const { userId } = await params;
  const detail = await getPlatformUserDetail(userId);
  if (!detail) notFound();

  const { user, organizations, listingsPublished } = detail;

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold">{user.name ?? user.email}</h1>
        <p className="platform-admin-muted">{user.email}</p>
      </header>

      <div className="platform-admin-stat-grid">
        <div className="platform-admin-card">
          <div className="platform-admin-muted">Email verified</div>
          <div className="platform-admin-stat">{user.emailVerified ? "Yes" : "No"}</div>
        </div>
        <div className="platform-admin-card">
          <div className="platform-admin-muted">Listings created</div>
          <div className="platform-admin-stat">{listingsPublished}</div>
        </div>
        <div className="platform-admin-card">
          <div className="platform-admin-muted">Joined</div>
          <div>{user.createdAt.toLocaleString("de-DE")}</div>
        </div>
      </div>

      <div className="platform-admin-card">
        <h2 className="font-medium">Organizations</h2>
        <ul className="mt-2 space-y-2 text-sm">
          {organizations.map((o) => (
            <li key={o.orgId}>
              {o.orgName} · {o.role} · agency {o.agencyStatus}
            </li>
          ))}
          {organizations.length === 0 ? (
            <li className="platform-admin-muted">No memberships</li>
          ) : null}
        </ul>
      </div>
    </div>
  );
}