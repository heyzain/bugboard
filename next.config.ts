import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components is off so the workspace pages can read their data on the
  // server without a Suspense fallback. The fallback stayed visible on a full
  // page load, so those pages showed "Loading…" for ever.
  cacheComponents: false,
  // Allow the dev server to serve HMR and other dev resources when the page is
  // opened on localhost while the server listens on 127.0.0.1 (and the reverse).
  allowedDevOrigins: ["127.0.0.1", "localhost"],
};

export default nextConfig;
