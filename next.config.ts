import type { NextConfig } from "next";

// PostHog reverse proxy target, following the region in NEXT_PUBLIC_POSTHOG_HOST
const posthogHost = process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim();

const nextConfig: NextConfig = {
  async rewrites() {
    if (!posthogHost) return [];
    const assetsHost = posthogHost.replace(".i.posthog.com", "-assets.i.posthog.com");
    return [
      { source: "/lg-relay/static/:path*", destination: `${assetsHost}/static/:path*` },
      { source: "/lg-relay/array/:path*", destination: `${assetsHost}/array/:path*` },
      { source: "/lg-relay/:path*", destination: `${posthogHost}/:path*` },
    ];
  },
  // PostHog API requests use trailing slashes, which must not be redirected
  skipTrailingSlashRedirect: true,
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
