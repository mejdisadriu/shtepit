import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  getDb: vi.fn(),
  readStoredObject: vi.fn(),
  readPublicMarketplaceMedia: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({
  getSession: mocks.getSession,
}));

vi.mock("@/lib/db/client", () => ({
  getDb: mocks.getDb,
}));

vi.mock("@/lib/media/service", () => ({
  readStoredObject: mocks.readStoredObject,
  readPublicMarketplaceMedia: mocks.readPublicMarketplaceMedia,
}));

import { GET as getStorageObject } from "@/app/api/storage/[orgId]/[objectId]/route";
import { GET as getMarketplaceMedia } from "@/app/api/marketplace/media/[propertyId]/[mediaId]/route";

describe("storage API access controls (unchanged by blob edge read)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 for private org storage without session", async () => {
    mocks.getSession.mockResolvedValue(null);

    const response = await getStorageObject(
      new Request("http://localhost/api/storage/org-1/obj-1"),
      { params: Promise.resolve({ orgId: "org-1", objectId: "obj-1" }) },
    );

    expect(response.status).toBe(401);
    expect(mocks.readStoredObject).not.toHaveBeenCalled();
  });

  it("returns 404 when user is not a member of the org", async () => {
    mocks.getSession.mockResolvedValue({ user: { id: "u1" } });
    mocks.getDb.mockReturnValue({
      select: () => ({
        from: () => ({
          where: () => ({
            limit: async () => [],
          }),
        }),
      }),
    });

    const response = await getStorageObject(
      new Request("http://localhost/api/storage/org-1/obj-1"),
      { params: Promise.resolve({ orgId: "org-1", objectId: "obj-1" }) },
    );

    expect(response.status).toBe(404);
    expect(mocks.readStoredObject).not.toHaveBeenCalled();
  });

  it("delegates to readStoredObject only after membership check", async () => {
    mocks.getSession.mockResolvedValue({ user: { id: "u1", email: "a@b.c" } });
    mocks.getDb.mockReturnValue({
      select: () => ({
        from: () => ({
          where: () => ({
            limit: async () => [
              { membershipId: "m1", role: "owner", organizationId: "org-1" },
            ],
          }),
        }),
      }),
    });
    mocks.readStoredObject.mockResolvedValue({
      buffer: Buffer.from([1, 2]),
      mimeType: "image/png",
      filename: "x.png",
    });

    const response = await getStorageObject(
      new Request("http://localhost/api/storage/org-1/obj-1"),
      { params: Promise.resolve({ orgId: "org-1", objectId: "obj-1" }) },
    );

    expect(response.status).toBe(200);
    expect(mocks.readStoredObject).toHaveBeenCalledOnce();
    expect(response.headers.get("Cache-Control")).toBe("private, max-age=3600");
  });

  it("marketplace media uses DB gate and public cache headers", async () => {
    mocks.readPublicMarketplaceMedia.mockResolvedValue({
      buffer: Buffer.from([9]),
      mimeType: "image/jpeg",
      filename: "cover.jpg",
    });

    const response = await getMarketplaceMedia(
      new Request("http://localhost/api/marketplace/media/p1/m1"),
      { params: Promise.resolve({ propertyId: "p1", mediaId: "m1" }) },
    );

    expect(response.status).toBe(200);
    expect(mocks.readPublicMarketplaceMedia).toHaveBeenCalledWith("p1", "m1");
    expect(response.headers.get("Cache-Control")).toBe("public, max-age=3600");
    expect(mocks.getSession).not.toHaveBeenCalled();
  });

  it("marketplace media returns 404 when readPublicMarketplaceMedia yields null", async () => {
    mocks.readPublicMarketplaceMedia.mockResolvedValue(null);

    const response = await getMarketplaceMedia(
      new Request("http://localhost/api/marketplace/media/p1/m1"),
      { params: Promise.resolve({ propertyId: "p1", mediaId: "m1" }) },
    );

    expect(response.status).toBe(404);
  });
});