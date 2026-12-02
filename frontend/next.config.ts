import { resolve } from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: { root: resolve(__dirname, "..") },
  skipTrailingSlashRedirect: true,
  cacheComponents: true,
  partialPrefetching: true,
  async rewrites() {
    const backend = process.env.BACKEND_URL ?? "http://localhost:3001";
    return [{
      source: "/socket.io/:path*",
      destination: backend + "/socket.io/",
    }, { source: "/api/login", destination: backend + "/api/login" }];
  },
};

export default nextConfig;
