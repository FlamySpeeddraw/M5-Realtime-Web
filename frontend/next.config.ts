import { resolve } from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: { root: resolve(__dirname, "..") },
  skipTrailingSlashRedirect: true,
  cacheComponents: true,
  partialPrefetching: true,
  async rewrites() {
    return [{
      source: "/socket.io/:path*",
      destination: (process.env.BACKEND_URL ?? "http://localhost:3001") + "/socket.io/",
    }];
  },
};

export default nextConfig;
