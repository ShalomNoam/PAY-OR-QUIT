import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The file storage reads data/ at runtime, so the JSON has to ship with the server bundle.
  outputFileTracingIncludes: { "/*": ["./data/games.json", "./data/reports/**", "./data/reviews/**", "./data/classifications/**", "./data/scans/**"] },
  // The landing page used to live at /intro. Links that were already shared keep working.
  redirects: async () => [{ source: "/intro", destination: "/", permanent: false }],
  images: { remotePatterns: [{ hostname: "play-lh.googleusercontent.com" }, { hostname: "*.mzstatic.com" }] },
  // The chat button sits in a bottom corner in both directions, so the dev badge goes to the top.
  devIndicators: { position: "top-right" },
  serverExternalPackages: ["google-play-scraper"],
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
