import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // File names of the Earth images don't change with their contents, so they are not cached forever.
  headers: async () => [
    {
      source: "/textures/:path*",
      headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }],
    },
  ],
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
