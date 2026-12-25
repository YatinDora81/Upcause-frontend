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
    ];
  },
};

export default nextConfig;
