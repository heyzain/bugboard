import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Allow the dev server to serve HMR and other dev resources when the page is
  // opened on localhost while the server listens on 127.0.0.1 (and the reverse).
  allowedDevOrigins: ["127.0.0.1", "localhost"],
};

export default nextConfig;
