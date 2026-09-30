import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The repository documents itself through README.md and docs/adr; generated
  // agent rule files would be a second, silently diverging source of truth.
  agentRules: false,

  // Fail the build on type errors rather than shipping them. Next 16 no
  // longer runs ESLint during the build, so `pnpm lint` is a separate step.
  typescript: { ignoreBuildErrors: false },

  poweredByHeader: false,

  // Property media server actions accept up to 15 MB documents / 8 MB images
  // (see src/lib/properties/mutations/media.ts); default Next limit is 1 MB.
  experimental: {
    serverActions: {
      bodySizeLimit: "18mb",
    },
  },

  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },

  async redirects() {
    return [
      { source: "/marketplace", destination: "/", permanent: true },
      {
        source: "/marketplace/:propertyId",
        destination: "/listing/:propertyId",
        permanent: true,
      },
      { source: "/marketplace/:path*", destination: "/:path*", permanent: true },
    ];
  },
};

export default nextConfig;
