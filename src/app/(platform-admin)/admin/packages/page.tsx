import {
  adminSavePackageFormAction,
  adminUpdatePackageFormAction,
} from "@/app/(platform-admin)/admin/actions";
import { getDb } from "@/lib/db/client";
import { promotionPackages } from "@/lib/db/schema";
import { requirePlatformAdmin } from "@/lib/platform-admin/guards";

export const dynamic = "force-dynamic";

export default async function AdminPackagesPage() {
  await requirePlatformAdmin("/admin/packages");
  const packages = await getDb().select().from(promotionPackages).orderBy(promotionPackages.sortOrder);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">Promotion packages</h1>
        <p className="platform-admin-muted mt-1">Configure pricing, duration, and visibility tiers.</p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        {packages.map((pkg) => (
          <form
            key={pkg.id}
            action={adminUpdatePackageFormAction.bind(null, pkg.id)}
            className="platform-admin-card space-y-2 text-sm"
          >
            <label className="block">
              Slug
              <input name="slug" defaultValue={pkg.slug} className="mt-1 w-full rounded border border-white/10 bg-white/5 px-2 py-1" />
            </label>
            <label className="block">
              Name
              <input name="name" defaultValue={pkg.name} className="mt-1 w-full rounded border border-white/10 bg-white/5 px-2 py-1" />
            </label>
            <label className="block">
              Description
              <textarea name="description" defaultValue={pkg.description ?? ""} className="mt-1 w-full rounded border border-white/10 bg-white/5 px-2 py-1" rows={2} />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label>
                Price (cents)
                <input name="priceCents" type="number" defaultValue={pkg.priceCents} className="mt-1 w-full rounded border border-white/10 bg-white/5 px-2 py-1" />
              </label>
              <label>
                Days
                <input name="durationDays" type="number" defaultValue={pkg.durationDays} className="mt-1 w-full rounded border border-white/10 bg-white/5 px-2 py-1" />
              </label>
            </div>
            <label>
              Tier
              <select name="tier" defaultValue={pkg.tier} className="mt-1 w-full rounded border border-white/10 bg-white/5 px-2 py-1">
                <option value="featured">featured</option>
                <option value="premium">premium</option>
                <option value="homepage_featured">homepage_featured</option>
                <option value="location_boost">location_boost</option>
                <option value="extended_duration">extended_duration</option>
              </select>
            </label>
            <label>
              Features (one per line)
              <textarea
                name="features"
                defaultValue={(pkg.features as string[]).join("\n")}
                className="mt-1 w-full rounded border border-white/10 bg-white/5 px-2 py-1 font-mono text-xs"
                rows={3}
              />
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="active" defaultChecked={pkg.active} />
              Active
            </label>
            <label>
              Sort order
              <input name="sortOrder" type="number" defaultValue={pkg.sortOrder} className="mt-1 w-full rounded border border-white/10 bg-white/5 px-2 py-1" />
            </label>
            <button type="submit" className="rounded bg-white/15 px-3 py-1.5 font-medium">
              Save package
            </button>
          </form>
        ))}
      </div>

      <form action={adminSavePackageFormAction} className="platform-admin-card max-w-lg space-y-2 text-sm">
        <h2 className="font-medium">New package</h2>
        <input name="slug" placeholder="slug" required className="w-full rounded border border-white/10 bg-white/5 px-2 py-1" />
        <input name="name" placeholder="Name" required className="w-full rounded border border-white/10 bg-white/5 px-2 py-1" />
        <textarea name="description" placeholder="Description" className="w-full rounded border border-white/10 bg-white/5 px-2 py-1" rows={2} />
        <div className="grid grid-cols-2 gap-2">
          <input name="priceCents" type="number" placeholder="Price cents" required className="rounded border border-white/10 bg-white/5 px-2 py-1" />
          <input name="durationDays" type="number" placeholder="Days" required className="rounded border border-white/10 bg-white/5 px-2 py-1" />
        </div>
        <select name="tier" defaultValue="featured" className="w-full rounded border border-white/10 bg-white/5 px-2 py-1">
          <option value="featured">featured</option>
          <option value="premium">premium</option>
          <option value="homepage_featured">homepage_featured</option>
        </select>
        <textarea name="features" placeholder="features" className="w-full rounded border border-white/10 bg-white/5 px-2 py-1" rows={2} />
        <label className="flex items-center gap-2">
          <input type="checkbox" name="active" defaultChecked />
          Active
        </label>
        <input name="sortOrder" type="number" defaultValue={100} className="w-full rounded border border-white/10 bg-white/5 px-2 py-1" />
        <button type="submit" className="rounded bg-emerald-700/80 px-3 py-1.5">
          Create package
        </button>
      </form>
    </div>
  );
}