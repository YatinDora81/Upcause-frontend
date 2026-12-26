import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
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
  // architecture §8.6. `/signup` is not a route: the source has no signup page, only the
  // capture-phase `form[data-start]` handler that opens the dialog in place.
  async redirects() {
    return [
      { source: "/invite", destination: "/monitors", permanent: false },
      { source: "/invite/:p*", destination: "/monitors", permanent: false },
      { source: "/signup", destination: "/", permanent: false },
      { source: "/settings/plan", destination: "/settings/billing", permanent: false },
      { source: "/settings/keys", destination: "/settings/security", permanent: false },
      { source: "/settings/sso", destination: "/settings/security", permanent: false },
      { source: "/settings/code", destination: "/settings", permanent: false },
      { source: "/settings/groups", destination: "/settings", permanent: false },
    ];
  },
};

export default nextConfig;
