import { describe, expect, it } from "vitest";

import {
  filterAgencyOrganizations,
  hasPrivateSellerAccess,
  isGuestListingsOrganization,
} from "@/lib/auth/account-routing";
import { GUEST_LISTINGS_ORG_ID, GUEST_LISTINGS_ORG_SLUG } from "@/lib/properties/guest-listings-config";

describe("account routing helpers", () => {
  it("treats guest pool org as non-agency", () => {
    const guest = {
      id: GUEST_LISTINGS_ORG_ID,
      slug: GUEST_LISTINGS_ORG_SLUG,
      name: "Pool",
      logo: null,
    };
    const agency = { id: "org_real", slug: "acme", name: "Acme", logo: null };
    expect(isGuestListingsOrganization(guest)).toBe(true);
    expect(filterAgencyOrganizations([guest, agency])).toEqual([agency]);
    expect(hasPrivateSellerAccess([guest])).toBe(true);
    expect(hasPrivateSellerAccess([agency])).toBe(false);
  });

  it("reads guest kind from organization metadata", () => {
    expect(
      isGuestListingsOrganization({
        id: "other",
        slug: "other",
        metadata: JSON.stringify({ kind: "guest-listings-pool" }),
      }),
    ).toBe(true);
  });
});
